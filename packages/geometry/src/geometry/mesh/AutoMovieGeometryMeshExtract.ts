import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
  IAutoMovieMeshExtract,
  IAutoMovieMeshSectionChain,
  IAutoMovieMeshSectionCut,
  IAutoMovieMillimeterMesh,
} from "@automovie/interface";

import { hypotBinary64 } from "../../internal/binary64/binary64Operations";
import { projectParallelSections as projectParallelSectionsInternal } from "../../internal/mesh-building/projectParallelSections";
import { meshWeldDistance } from "../../internal/mesh-topology/meshWeldDistance";
import { measureTuplePlanarArea } from "../../internal/planar-area/measureTuplePlanarArea";
import { placeRingInRing } from "../../internal/planar-outline/placeRingInRing";
import { AutoMovieGeometrySolidVector } from "../solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieMeshSectionFrame } from "./IAutoMovieMeshSectionFrame";

/**
 * Exact plane sections of a dense triangle mesh at stations along a frame axis,
 * with their chained loops, extreme points in requested in-plane directions and
 * artifact flags. It is an analysis of an existing mesh, kept apart from
 * construction, whose sources are authored and never fitted to samples: a
 * modeler reads a reference here and authors the source by eye.
 */
export namespace AutoMovieGeometryMeshExtract {
  /** One merged foreground interval projected onto a transverse section axis. */
  export interface IProjectedSectionInterval {
    readonly left: number;
    readonly right: number;
  }

  /**
   * Project a triangle or quad mesh across ascending parallel planes along one coordinate
   * axis, binning vertices once and emitting merged disjoint intervals along both transverse
   * axes using the same half-open crossing rule as {@link outline}.
   *
   * @param vertices Flat XYZ coordinates (length `3 * vertexCount`).
   * @param faces Triangle (3-index) or quad (4-index, diagonal `0-2`) faces.
   * @param cuts Strictly ascending cut plane coordinates along `axis`.
   * @param axis Cut plane normal axis (`0` = X, `1` = Y, `2` = Z; default `2`).
   * @returns Merged intervals per cut along `(axis + 1) % 3` and `(axis + 2) % 3`.
   */
  export function projectParallelSections(
    vertices: ArrayLike<number>,
    faces: readonly (readonly number[])[],
    cuts: readonly number[],
    axis: 0 | 1 | 2 = 2,
  ): {
    readonly firstAxis: IProjectedSectionInterval[][];
    readonly secondAxis: IProjectedSectionInterval[][];
  } {
    return projectParallelSectionsInternal(vertices, faces, cuts, axis);
  }

  /** What a section reading takes besides its stations. */
  export interface IOutlineOptions {
    /**
     * Unit directions in the section plane whose farthest crossings are read,
     * along the two frame axes after the station axis. Omit for none.
     */
    readonly directions?: readonly (readonly [number, number])[];

    /**
     * Admitted departure of an extreme from the mean of its two neighbouring
     * stations', millimetres. A larger one is flagged. Omit to flag none.
     */
    readonly jump?: number;

    /**
     * Longest gap between the ends of open chains that the outer boundaries
     * close, millimetres. Omit to close only ends that meet: a closed mesh
     * leaves no gap, and only the author of an open one knows which are his.
     */
    readonly bridge?: number;
  }

  /** A mesh's referenced extent along one axis and its sections across it. */
  export interface IUpright {
    /** Lowest referenced coordinate along the axis, in millimetres. */
    readonly floor: number;
    /** Highest referenced coordinate along the axis, in millimetres. */
    readonly crown: number;
    /**
     * Cut at millimetres above the floor, optionally restricting all three triangle
     * owners. The farthest crossings are read along the unit `directions`, each along
     * the third and the first axis; none when omitted. The outer boundaries close
     * gaps up to `bridge` millimetres, only meeting ends when omitted.
     */
    cut(
      height: number,
      selected: boolean,
      directions?: IOutlineOptions["directions"],
      bridge?: IOutlineOptions["bridge"],
    ): IAutoMovieMeshSectionCut;
  }

  /**
   * Capture an admitted Y-up triangle mesh in metres. The returned reader owns
   * its coordinates and indices. A restricted section includes only triangles
   * whose three owners match the predicate. Both views use the whole mesh's
   * floor, even when no selected triangle reaches it.
   *
   * @param mesh The finite indexed surface with optional owner charts.
   * @param include Select owners. Without charts or a predicate both views coincide.
   * @returns Vertical bounds and horizontal sections in millimetres.
   */
  export function prepareUpright(
    mesh: Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "indices"> &
      Partial<Pick<IAutoMovieConstructionRealization.IMesh, "coordinates" | "owners">>,
    include?: (owner: string) => boolean,
  ): IUpright {
    return prepareAlong(
      mesh,
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      include,
    );
  }

  /**
   * Capture a triangle mesh in metres for sections across any axis, such as a
   * lying figure, a wheel or a leaning post. It reads as {@link prepareUpright}
   * does, with the second of the given axes in the place of Y.
   *
   * @param mesh The finite indexed surface with optional owner charts.
   * @param axes Orthonormal right-handed axes; sections lie across the second.
   * @param include Select owners. Without charts or a predicate both views coincide.
   * @returns Bounds along the axis and sections across it in millimetres.
   */
  export function prepareAlong(
    mesh: Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "indices"> &
      Partial<Pick<IAutoMovieConstructionRealization.IMesh, "coordinates" | "owners">>,
    axes: IAutoMovieMeshSectionFrame["axes"],
    include?: (owner: string) => boolean,
  ): IUpright {
    const positions = new Float64Array(mesh.positions.length);
    for (let i = 0; i < positions.length; ++i)
      positions[i] = mesh.positions[i]! * 1000;
    const indices = Uint32Array.from(mesh.indices);
    const selected = include === undefined
      ? undefined
      : mesh.owners?.map(include);
    const mask = selected === undefined || mesh.coordinates === undefined
      ? undefined
      : new Uint8Array(positions.length / 3);
    if (mask !== undefined)
      for (let i = 0; i < mask.length; ++i)
        mask[i] = selected![mesh.coordinates![3 * i]!] ? 1 : 0;
    return upright(positions, indices, axes, mask);
  }

  /**
   * The exact plane sections of a mesh at stations along one frame axis: each
   * triangle edge crossing the plane `dot(p - origin, axis) = station` gives
   * its exact crossing point (a vertex on the plane counts as just above it, so
   * a triangle crosses on exactly zero or two edges and no edge lies in the
   * plane). Each triangle's two crossings form one segment; segments are
   * chained through their shared edges into loops. A crossing used by other
   * than two segments is a dangling end, and the sample is flagged "open". The
   * extremes are taken over the crossings, which a polygonal section's extremes
   * always are. An extreme leaving the mean of its two neighbouring stations'
   * by more than a requested jump is flagged. The outer boundaries join open
   * chains that meet, and across gaps up to a requested bridge, each bridged
   * gap flagged "bridged" and chains still open flagged "unclosed", and drop the
   * pieces enclosed by another (see {@link IAutoMovieMeshSectionCut.outer}).
   *
   * @param mesh The mesh.
   * @param frame The frame.
   * @param stations Stations along the frame axis, millimetres, in order.
   * @param axis Index of the station axis in `frame.axes`.
   * @param options Directions to read, jumps to flag and gaps to close.
   * @returns One section per station, in the given order.
   */
  export function outline(
    mesh: IAutoMovieMillimeterMesh,
    frame: IAutoMovieMeshSectionFrame,
    stations: readonly number[],
    axis: 0 | 1 | 2,
    options: IOutlineOptions = {},
  ): IAutoMovieMeshSectionCut[] {
    return prepareOutline(mesh, frame, axis)(stations, options);
  }

  /**
   * Prepare the vertex heights for repeated {@link outline} queries on one mesh
   * and frame axis. Keep the mesh and frame fixed while using the returned
   * function. Stations are millimetres from the frame origin along that axis.
   * Each query takes its own options and checks jumps only between neighbours
   * in its own station list.
   *
   * @param mesh The fixed mesh.
   * @param frame The fixed section frame.
   * @param axis Index of the station axis in `frame.axes`.
   * @returns A function taking stations in order and the options of that query.
   */
  export function prepareOutline(
    mesh: IAutoMovieMillimeterMesh,
    frame: IAutoMovieMeshSectionFrame,
    axis: 0 | 1 | 2,
  ): (
    stations: readonly number[],
    options?: IOutlineOptions,
  ) => IAutoMovieMeshSectionCut[] {
    const n: AutoMovieVector3Tuple = frame.axes[axis];
    const height: Float64Array = new Float64Array(mesh.positions.length / 3);
    for (let v: number = 0; v < height.length; ++v)
      height[v] = AutoMovieGeometrySolidVector.dot(
        AutoMovieGeometrySolidVector.sub(at(mesh, v), frame.origin),
        n,
      );
    return (
      stations: readonly number[],
      options: IOutlineOptions = {},
    ): IAutoMovieMeshSectionCut[] =>
      outlineWithHeights(mesh, frame, stations, axis, height, options);
  }

  function upright(
    positions: Float64Array,
    indices: Uint32Array,
    axes: IAutoMovieMeshSectionFrame["axes"],
    mask?: Uint8Array,
  ): IUpright {
    const [across, up, along] = axes;
    /** Coordinate along the section axis, millimetres. */
    function level(i: number): number {
      return (
        positions[3 * i]! * up[0] +
        positions[3 * i + 1]! * up[1] +
        positions[3 * i + 2]! * up[2]
      );
    }
    let floor: number = Infinity;
    let crown: number = -Infinity;
    for (const index of indices) {
      const y: number = level(index);
      if (y < floor) floor = y;
      if (y > crown) crown = y;
    }
    const frame: IAutoMovieMeshSectionFrame = {
      origin: scale(up, floor),
      axes: [across, up, along],
    };
    let heights: Float64Array | undefined;
    let subset: number[] | undefined;
    const last: { cut: IAutoMovieMeshSectionCut; asked: string }[] = [];
    function cut(
      height: number,
      selected: boolean,
      directions: IOutlineOptions["directions"] = [],
      bridge: number = 0,
    ): IAutoMovieMeshSectionCut {
      const slot: number = selected && mask !== undefined ? 1 : 0;
      const prior: (typeof last)[number] | undefined = last[slot];
      const asked: string = JSON.stringify([directions, bridge]);
      if (
        prior !== undefined &&
        Object.is(height, prior.cut.station) &&
        prior.asked === asked
      )
        return structuredClone(prior.cut);
      if (heights === undefined) {
        heights = new Float64Array(positions.length / 3);
        for (let i = 0; i < heights.length; ++i) heights[i] = level(i) - floor;
      }
      if (selected && mask !== undefined && subset === undefined) {
        subset = [];
        for (let i = 0; i < indices.length; i += 3) {
          const a: number = indices[i]!, b: number = indices[i +
            1]!, c: number = indices[i +
            2]!;
          if (mask[a] && mask[b] && mask[c]) subset.push(a, b, c);
        }
      }
      const result: IAutoMovieMeshSectionCut = outlineWithHeights(
        {
          positions,
          indices: selected && subset !== undefined ? subset : indices,
        },
        frame,
        [height],
        1,
        heights,
        { directions, bridge },
      )[0]!;
      last[slot] = { cut: result, asked };
      return structuredClone(result);
    }
    return { floor, crown, cut };
  }

  /** Cut a station list using its frame's prepared vertex heights. */
  function outlineWithHeights(
    mesh: IAutoMovieMillimeterMesh,
    frame: IAutoMovieMeshSectionFrame,
    stations: readonly number[],
    axis: 0 | 1 | 2,
    height: Float64Array,
    { directions: requested = [], jump: admitted, bridge = 0 }: IOutlineOptions,
  ): IAutoMovieMeshSectionCut[] {
    const n: AutoMovieVector3Tuple = frame.axes[axis];
    const a: AutoMovieVector3Tuple = frame.axes[((axis + 1) % 3) as 0 | 1 | 2];
    const b: AutoMovieVector3Tuple = frame.axes[((axis + 2) % 3) as 0 | 1 | 2];
    const count: number = Math.floor(mesh.indices.length / 3);
    // Crossings closer than the mesh's own weld are one point.
    const near: number = meshWeldDistance(mesh.positions);
    const directions: AutoMovieVector3Tuple[] = requested.map(
      ([x, y]): AutoMovieVector3Tuple =>
        AutoMovieGeometrySolidVector.add(scale(a, x), scale(b, y)),
    );
    const sections: IAutoMovieMeshSectionCut[] = stations.map(
      (station: number): IAutoMovieMeshSectionCut => {
        // Crossing points by the edge they lie on, and each triangle's segment between two edges.
        const point: Map<string, AutoMovieVector3Tuple> = new Map();
        const segments: [string, string][] = [];
        /** Whether a vertex is above the plane; on it counts as above. */
        function above(v: number): boolean {
          return height[v]! - station >= 0;
        }
        for (let t: number = 0; t < count; ++t) {
          const ids: number[] = [
            mesh.indices[3 * t]!,
            mesh.indices[3 * t + 1]!,
            mesh.indices[3 * t + 2]!,
          ];
          const nodes: string[] = [];
          for (let k: number = 0; k < 3; ++k) {
            const i: number = ids[k]!;
            const j: number = ids[(k + 1) % 3]!;
            if (above(i) === above(j)) continue;
            const key: string = i < j ? `${i},${j}` : `${j},${i}`;
            if (!point.has(key)) {
              const di: number = height[i]! - station;
              const dj: number = height[j]! - station;
              const p: AutoMovieVector3Tuple = at(mesh, i);
              const q: AutoMovieVector3Tuple = at(mesh, j);
              const w: number = di / (di - dj);
              point.set(key, [
                p[0] + w * (q[0] - p[0]),
                p[1] + w * (q[1] - p[1]),
                p[2] + w * (q[2] - p[2]),
              ]);
            }
            nodes.push(key);
          }
          // Under the perturbation a triangle crosses on zero or two edges. The
          // segment runs along n x N (N the triangle's winding normal), so on a
          // consistently wound closed surface every piece of the cut turns the
          // same way round the solid and its ends meet tail to head.
          if (nodes.length === 2) {
            const winding: AutoMovieVector3Tuple =
              AutoMovieGeometrySolidVector.cross(
                AutoMovieGeometrySolidVector.sub(
                  at(mesh, ids[1]!),
                  at(mesh, ids[0]!),
                ),
                AutoMovieGeometrySolidVector.sub(
                  at(mesh, ids[2]!),
                  at(mesh, ids[0]!),
                ),
              );
            const along: number = AutoMovieGeometrySolidVector.dot(
              AutoMovieGeometrySolidVector.sub(
                point.get(nodes[1]!)!,
                point.get(nodes[0]!)!,
              ),
              AutoMovieGeometrySolidVector.cross(n, winding),
            );
            segments.push(
              along >= 0 ? [nodes[0]!, nodes[1]!] : [nodes[1]!, nodes[0]!],
            );
          }
        }
        if (point.size === 0)
          return {
            station,
            count: 0,
            loops: [],
            outer: [],
            extremes: null,
            flags: [],
          };
        const centre: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
          frame.origin,
          scale(n, station),
        );
        const extremes: IAutoMovieMeshExtract.IExtreme[] = [];
        for (const d of directions) {
          let best: IAutoMovieMeshExtract.IExtreme | null = null;
          for (const p of point.values()) {
            const reach: number = AutoMovieGeometrySolidVector.dot(
              AutoMovieGeometrySolidVector.sub(p, centre),
              d,
            );
            if (best === null || reach > best.reach) best = { point: p, reach };
          }
          extremes.push(best!);
        }
        const { loops, dangling } = chain(
          segments,
          (key: string): [number, number] => {
            const p: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
              point.get(key)!,
              centre,
            );
            return [
              AutoMovieGeometrySolidVector.dot(p, a),
              AutoMovieGeometrySolidVector.dot(p, b),
            ];
          },
          near,
        );
        const broken: number = loops.filter(
          (l: IAutoMovieMeshSectionChain): boolean => !l.closed,
        ).length;
        const envelope: IOutlineEnvelope = enclose(loops, bridge, near);
        const flags: string[] =
          dangling === 0
            ? []
            : [
                `open: ${dangling} dangling crossings in ${broken} broken chains`,
              ];
        flags.push(...envelope.gaps);
        if (envelope.unclosed !== 0)
          flags.push(
            `unclosed: ${envelope.unclosed} chains left open${bridge > 0 ? ` past the ${bridge} mm bridge` : ""}`,
          );
        return {
          station,
          count: point.size,
          loops,
          outer: envelope.outer,
          extremes,
          flags,
        };
      },
    );
    if (admitted === undefined) return sections;
    for (let i: number = 1; i + 1 < sections.length; ++i) {
      const [p, c, q] = [
        sections[i - 1]!.extremes,
        sections[i]!.extremes,
        sections[i + 1]!.extremes,
      ];
      if (p === null || c === null || q === null) continue;
      for (const [k, [x, y]] of requested.entries()) {
        const jump: number =
          c[k]!.reach - (p[k]!.reach + q[k]!.reach) / 2;
        if (Math.abs(jump) > admitted)
          sections[i]!.flags.push(`jump ${x},${y}: ${jump.toFixed(3)} mm`);
      }
    }
    return sections;
  }

  /**
   * Chain a section's segments through their shared crossings.
   *
   * Chains start first at crossings of other than two segments (open ends),
   * then anywhere left (closed loops). Consecutive points within `near` merge.
   */
  function chain(
    segments: readonly [string, string][],
    place: (key: string) => [number, number],
    near: number,
  ): IChainResult {
    const incident: Map<string, number[]> = new Map();
    for (let s: number = 0; s < segments.length; ++s)
      for (const key of segments[s]!) {
        const list: number[] | undefined = incident.get(key);
        if (list === undefined) incident.set(key, [s]);
        else list.push(s);
      }
    let dangling: number = 0;
    for (const list of incident.values()) if (list.length !== 2) dangling += 1;
    const used: Uint8Array = new Uint8Array(segments.length);
    const loops: IAutoMovieMeshSectionChain[] = [];
    /** Walk one chain from a crossing, marking its segments used. */
    function walk(start: string): void {
      const keys: string[] = [start];
      let node: string = start;
      // Steps along and against the segments' winding direction.
      let along: number = 0;
      for (;;) {
        const next: number | undefined = incident
          .get(node)!
          .find((s: number): boolean => used[s] === 0);
        if (next === undefined) break;
        used[next] = 1;
        const [p, q] = segments[next]!;
        along += p === node ? 1 : -1;
        node = p === node ? q : p;
        keys.push(node);
        if (node === start) break;
      }
      const closed: boolean = keys.length > 3 && keys.at(-1) === start;
      if (closed) keys.pop();
      // The chain follows the winding of most of its segments.
      if (along < 0) keys.reverse();
      const points: [number, number][] = [];
      for (const key of keys) {
        const p: [number, number] = place(key);
        const last: [number, number] | undefined = points.at(-1);
        if (
          last === undefined ||
          hypotBinary64(p[0] - last[0], p[1] - last[1]) > near
        )
          points.push(p);
      }
      if (
        closed &&
        points.length > 1 &&
        hypotBinary64(
          points[0]![0] - points.at(-1)![0],
          points[0]![1] - points.at(-1)![1],
        ) <= near
      )
        points.pop();
      loops.push({ points, closed });
    }
    for (const [key, list] of incident)
      if (list.length !== 2 && list.some((s: number): boolean => used[s] === 0))
        walk(key);
    for (let s: number = 0; s < segments.length; ++s)
      if (used[s] === 0) walk(segments[s]![0]);
    return { loops, dangling };
  }

  /**
   * Read a cut's outer boundaries, largest area first.
   *
   * Open chains join end to end, nearest ends first while the gap stays within
   * `bridge`, or within `near`, where both ends are one point: tail to head
   * first, then with a chain reversed. A chain whose tail meets its head closes.
   * Pieces enclosed by another (even-odd at their first point) are dropped.
   */
  function enclose(
    pieces: readonly IAutoMovieMeshSectionChain[],
    bridge: number,
    near: number,
  ): IEncloseResult {
    const closed: [number, number][][] = pieces
      .filter((l: IAutoMovieMeshSectionChain): boolean => l.closed)
      .map((l: IAutoMovieMeshSectionChain): [number, number][] => l.points);
    const open: [number, number][][] = pieces
      .filter(
        (l: IAutoMovieMeshSectionChain): boolean =>
          !l.closed && l.points.length >= 1,
      )
      .map((l: IAutoMovieMeshSectionChain): [number, number][] =>
        l.points.slice(),
      );
    const gaps: string[] = [];
    const reach: number = Math.max(bridge, near);
    /** Measure the distance between two section points. */
    function distance(
      p: readonly [number, number],
      q: readonly [number, number],
    ): number {
      return hypotBinary64(p[0] - q[0], p[1] - q[1]);
    }
    for (const reversible of [false, true]) {
      for (;;) {
        // The nearest joinable pair: i's tail to j's head, after reversing i or j when allowed.
        let best: IEncloseBest | null = null;
        for (let i: number = 0; i < open.length; ++i)
          for (let j: number = 0; j < open.length; ++j) {
            const a: [number, number][] = open[i]!;
            const b: [number, number][] = open[j]!;
            const options: [boolean, boolean][] =
              i === j
                ? a.length >= 3
                  ? [[false, false]]
                  : []
                : reversible
                  ? [
                      [false, false],
                      [false, true],
                      [true, false],
                    ]
                  : [[false, false]];
            for (const [flipI, flipJ] of options) {
              const tail: [number, number] = flipI ? a[0]! : a.at(-1)!;
              const head: [number, number] = flipJ ? b.at(-1)! : b[0]!;
              const gap: number = distance(tail, head);
              if (gap <= reach && (best === null || gap < best.gap))
                best = { i, j, flipI, flipJ, gap };
            }
          }
        if (best === null) break;
        const a: [number, number][] = best.flipI
          ? open[best.i]!.slice().reverse()
          : open[best.i]!;
        if (best.gap > near)
          gaps.push(
            `bridged: ${best.gap.toFixed(3)} mm${best.flipI || best.flipJ ? " (a chain reversed)" : ""}`,
          );
        if (best.i === best.j) {
          closed.push(best.gap > near ? a : a.slice(0, -1));
          open.splice(best.i, 1);
          continue;
        }
        const b: [number, number][] = best.flipJ
          ? open[best.j]!.slice().reverse()
          : open[best.j]!;
        const joined: [number, number][] =
          best.gap > near ? a.concat(b) : a.concat(b.slice(1));
        open[best.i] = joined;
        open.splice(best.j, 1);
      }
    }
    const loops: IEncloseLoop[] = closed
      .filter((p: [number, number][]): boolean => p.length >= 3)
      .map(
        (
          points: [number, number][],
        ): { points: [number, number][]; area: number } => ({
          points,
          area: Math.abs(measureTuplePlanarArea(points)),
        }),
      );
    loops.sort(
      (x: { area: number }, y: { area: number }): number => y.area - x.area,
    );
    const outer: IAutoMovieMeshSectionChain[] = [];
    for (let k: number = 0; k < loops.length; ++k) {
      let inside: boolean = false;
      for (let m: number = 0; m < loops.length && !inside; ++m)
        if (
          m !== k &&
          loops[m]!.area >= loops[k]!.area &&
          placeRingInRing(loops[k]!.points, loops[m]!.points) > 0
        )
          inside = true;
      if (!inside) outer.push({ points: loops[k]!.points, closed: true });
    }
    return { outer, gaps, unclosed: open.length };
  }

  /** Read a mesh vertex's position. */
  function at(
    mesh: IAutoMovieMillimeterMesh,
    v: number,
  ): AutoMovieVector3Tuple {
    return [
      mesh.positions[3 * v]!,
      mesh.positions[3 * v + 1]!,
      mesh.positions[3 * v + 2]!,
    ];
  }

  /** Scale a vector by a number. */
  function scale(a: AutoMovieVector3Tuple, k: number): AutoMovieVector3Tuple {
    return [a[0] * k, a[1] * k, a[2] * k];
  }

  /** A cut's outer boundaries with its gaps and unclosed chain count. */
  interface IOutlineEnvelope {
    outer: IAutoMovieMeshSectionChain[];
    gaps: string[];
    unclosed: number;
  }

  /** Chained segments with the count of crossings left dangling. */
  interface IChainResult {
    loops: IAutoMovieMeshSectionChain[];
    dangling: number;
  }

  /** The outer boundaries `enclose` returns. */
  interface IEncloseResult {
    outer: IAutoMovieMeshSectionChain[];
    gaps: string[];
    unclosed: number;
  }

  /** The nearest joinable chain ends, with any reversal and their gap. */
  interface IEncloseBest {
    i: number;
    j: number;
    flipI: boolean;
    flipJ: boolean;
    gap: number;
  }

  /** A closed piece with its signed area. */
  interface IEncloseLoop {
    points: [number, number][];
    area: number;
  }
}
