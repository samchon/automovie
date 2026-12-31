import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
  IAutoMovieMeshExtract,
  IAutoMovieMeshSectionChain,
  IAutoMovieMeshSectionCut,
  IAutoMovieMillimeterMesh,
} from "@automovie/interface";

import { hypotBinary64 } from "../../internal/binary64/binary64Operations";
import * as projectParallelSectionsModule from "../../internal/mesh-building/projectParallelSections";
import { encloseSectionChains } from "../../internal/mesh-section/encloseSectionChains";
import { prepareSectionTriangles } from "../../internal/mesh-section/prepareSectionTriangles";
import { sectionCoordinate } from "../../internal/mesh-section/sectionCoordinate";
import { wideSectionFraction } from "../../internal/mesh-section/wideSectionFraction";
import { weldDistance } from "../../internal/mesh-topology/weldDistance";
import { midpoint } from "../../internal/scalar-arithmetic/scalarArithmetic/midpoint";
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
    return projectParallelSectionsModule.projectParallelSections(vertices, faces, cuts, axis);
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

  /** A captured mesh, which can restrict its sections to other owners. */
  export interface IUprightCapture extends IUpright {
    /**
     * Read the same capture with another owner selection. Both readers share the
     * coordinates, bounds and triangle index, so no vertex is projected again.
     * Without owner charts every selection takes the whole mesh.
     */
    select(include: (owner: string) => boolean): IUprightCapture;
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
  ): IUprightCapture {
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
  ): IUprightCapture {
    const positions: Float64Array = new Float64Array(mesh.positions.length);
    const heights: Float64Array = new Float64Array(positions.length / 3);
    const [nx, ny, nz] = axes[1];
    const vertical: boolean = nx === 0 && ny === 1 && nz === 0;
    for (let i: number = 0; i < heights.length; ++i) {
      const offset: number = 3 * i;
      const x: number = mesh.positions[offset]! * 1000;
      const y: number = mesh.positions[offset + 1]! * 1000;
      const z: number = mesh.positions[offset + 2]! * 1000;
      positions[offset] = x;
      positions[offset + 1] = y;
      positions[offset + 2] = z;
      // The dot product determines the sign of a zero projection.
      heights[i] = vertical && y !== 0 ? y : x * nx + y * ny + z * nz;
    }
    const indices: Uint32Array = Uint32Array.from(mesh.indices);
    const frameAxes: IAutoMovieMeshSectionFrame["axes"] = [
      [...axes[0]], [nx, ny, nz], [...axes[2]],
    ];
    let chart: IOwnerChart | undefined;
    if (mesh.coordinates !== undefined && mesh.owners !== undefined) {
      const vertices: Float64Array = new Float64Array(heights.length);
      for (let i: number = 0; i < vertices.length; ++i)
        vertices[i] = mesh.coordinates[3 * i]!;
      chart = { owners: [...mesh.owners], vertices };
    }
    return upright(positions, indices, heights, frameAxes, chart, include);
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
    return stations.length === 0 ? [] : prepareOutline(mesh, frame, axis)(stations, options);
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
    const nx: number = n[0];
    const ny: number = n[1];
    const nz: number = n[2];
    const ox: number = frame.origin[0];
    const oy: number = frame.origin[1];
    const oz: number = frame.origin[2];
    const positions = mesh.positions;
    const height: Float64Array = new Float64Array(positions.length / 3);
    for (let v: number = 0; v < height.length; ++v) {
      const o: number = 3 * v;
      height[v] = (positions[o]! - ox) * nx + (positions[o + 1]! - oy) * ny +
        (positions[o + 2]! - oz) * nz;
    }
    const triangles = sectionReader(mesh.indices, height);
    return (
      stations: readonly number[],
      options: IOutlineOptions = {},
    ): IAutoMovieMeshSectionCut[] =>
      stations.length === 0
        ? []
        : outlineWithHeights(mesh, frame, stations, axis, height, options, triangles(stations.length));
  }

  /** A single cut scans directly. Build the index once when a second cut is requested. */
  function sectionReader(
    indices: ArrayLike<number>,
    height: Float64Array,
  ): (count: number) => ((station: number) => number[]) | undefined {
    let asked: boolean = false;
    let query: ((station: number) => number[]) | undefined;
    return (count: number): ((station: number) => number[]) | undefined => {
      if (count === 0) return undefined;
      if (asked || count > 1) query ??= prepareSectionTriangles(indices, height);
      asked = true;
      return query;
    };
  }

  function upright(
    positions: Float64Array,
    indices: Uint32Array,
    heights: Float64Array,
    axes: IAutoMovieMeshSectionFrame["axes"],
    chart: IOwnerChart | undefined,
    include: ((owner: string) => boolean) | undefined,
  ): IUprightCapture {
    const [across, up, along] = axes;
    let floor: number = Infinity;
    let crown: number = -Infinity;
    for (const index of indices) {
      const y: number = heights[index]!;
      if (y < floor) floor = y;
      if (y > crown) crown = y;
    }
    const frame: IAutoMovieMeshSectionFrame = {
      origin: scale(up, floor),
      axes: [across, up, along],
    };
    for (let i: number = 0; i < heights.length; ++i) heights[i] = heights[i]! - floor;
    const span: number = crown - floor;
    const triangles = sectionReader(indices, heights);
    return view(include);

    /** Read the capture for one owner selection, with its own last cuts. */
    function view(admit: ((owner: string) => boolean) | undefined): IUprightCapture {
      let mask: Uint8Array | undefined;
      if (admit !== undefined && chart !== undefined) {
        const selected: boolean[] = chart.owners.map((owner: string): boolean => admit(owner));
        mask = new Uint8Array(chart.vertices.length);
        for (let i: number = 0; i < mask.length; ++i)
          mask[i] = selected[chart.vertices[i]!] ? 1 : 0;
      }
      const last: {
        cut: IAutoMovieMeshSectionCut;
        directions: readonly (readonly [number, number])[];
        bridge: number;
      }[] = [];
      function cut(
        height: number,
        selected: boolean,
        directions: IOutlineOptions["directions"] = [],
        bridge: number = 0,
      ): IAutoMovieMeshSectionCut {
        // A face crosses only when its minimum is below and its maximum at or above.
        if (height <= 0 || height > span) return emptySection(height);
        const slot: number = selected && mask !== undefined ? 1 : 0;
        const prior: (typeof last)[number] | undefined = last[slot];
        if (
          prior !== undefined &&
          Object.is(height, prior.cut.station) &&
          Object.is(bridge, prior.bridge) &&
          directions.length === prior.directions.length &&
          directions.every(([x, y], i) =>
            Object.is(x, prior.directions[i]![0]) && Object.is(y, prior.directions[i]![1])
          )
        )
          return cloneSectionCut(prior.cut);
        const result: IAutoMovieMeshSectionCut = outlineWithHeights(
          { positions, indices },
          frame,
          [height],
          1,
          heights,
          { directions, bridge },
          triangles(1),
          selected ? mask : undefined,
        )[0]!;
        last[slot] = {
          cut: result, bridge,
          directions: directions.map(([x, y]): [number, number] => [x, y]),
        };
        return cloneSectionCut(result);
      }
      return { floor, crown, cut, select: view };
    }
  }

  /** The owner names of a captured mesh and the owner ordinal of each vertex. */
  interface IOwnerChart {
    readonly owners: readonly string[];
    readonly vertices: Float64Array;
  }

  function emptySection(station: number): IAutoMovieMeshSectionCut {
    return { station, count: 0, loops: [], outer: [], extremes: null, flags: [] };
  }

  /** Cut a station list using its frame's prepared vertex heights. */
  function outlineWithHeights(
    mesh: IAutoMovieMillimeterMesh,
    frame: IAutoMovieMeshSectionFrame,
    stations: readonly number[],
    axis: 0 | 1 | 2,
    height: Float64Array,
    { directions: requested = [], jump: admitted, bridge = 0 }: IOutlineOptions,
    triangles?: (station: number) => number[],
    mask?: Uint8Array,
  ): IAutoMovieMeshSectionCut[] {
    const n: AutoMovieVector3Tuple = frame.axes[axis];
    const a: AutoMovieVector3Tuple = frame.axes[((axis + 1) % 3) as 0 | 1 | 2];
    const b: AutoMovieVector3Tuple = frame.axes[((axis + 2) % 3) as 0 | 1 | 2];
    const count: number = Math.floor(mesh.indices.length / 3);
    // Each vertex pair has one integer key. For very large meshes use
    // nested numeric maps rather than rounding a product beyond 53 bits.
    const stride: number = height.length;
    const packed: boolean = stride * stride <= Number.MAX_SAFE_INTEGER;
    const directions: AutoMovieVector3Tuple[] = requested.map(
      ([x, y]): AutoMovieVector3Tuple =>
        AutoMovieGeometrySolidVector.add(scale(a, x), scale(b, y)),
    );
    const sections: IAutoMovieMeshSectionCut[] = stations.map(
      (station: number): IAutoMovieMeshSectionCut => {
        // Crossing points by the edge they lie on, and each triangle's segment between two edges.
        const point: Map<number, AutoMovieVector3Tuple> = new Map();
        // Largest endpoint coordinate of a crossed edge.
        let largest: number = 0;
        const segments: [number, number][] = [];
        const wide = packed ? undefined : new Map<number, Map<number, number>>();
        function edge(i: number, j: number): number {
          const lo: number = Math.min(i, j);
          const hi: number = Math.max(i, j);
          if (wide === undefined) return lo * stride + hi;
          let row: Map<number, number> | undefined = wide.get(lo);
          if (row === undefined) wide.set(lo, row = new Map());
          const key: number = row.get(hi) ?? point.size;
          row.set(hi, key);
          return key;
        }

        const hits: number[] | undefined = triangles?.(station);
        const limit: number = hits?.length ?? count;
        for (let index: number = 0; index < limit; ++index) {
          const t: number = hits === undefined ? index : hits[index]!;
          const first: number = mesh.indices[3 * t]!;
          const second: number = mesh.indices[3 * t + 1]!;
          const third: number = mesh.indices[3 * t + 2]!;
          if (mask !== undefined && (!mask[first] || !mask[second] || !mask[third])) continue;
          const firstAbove: boolean = height[first]! >= station;
          const secondAbove: boolean = height[second]! >= station;
          const thirdAbove: boolean = height[third]! >= station;
          if (hits === undefined && firstAbove === secondAbove && firstAbove === thirdAbove)
            continue;
          const positions = mesh.positions;
          let n0: number = -1;
          let n1: number = -1;
          let descending: boolean = false;
          let nodeCount: number = 0;
          for (let k: number = 0; k < 3; ++k) {
            const i: number = k === 0 ? first : k === 1 ? second : third;
            const j: number = k === 0 ? second : k === 1 ? third : first;
            const fromAbove: boolean = k === 0 ? firstAbove : k === 1 ? secondAbove : thirdAbove;
            const toAbove: boolean = k === 0 ? secondAbove : k === 1 ? thirdAbove : firstAbove;
            if (fromAbove === toAbove) continue;
            const key: number = edge(i, j);
            if (!point.has(key)) {
              const di: number = height[i]! - station;
              const dj: number = height[j]! - station;
              const span: number = di - dj;
              const w: number = Math.abs(span) === Infinity
                ? wideSectionFraction(height[i]!, height[j]!, station)
                : di / span;
              const pi: number = 3 * i;
              const pj: number = 3 * j;
              const px: number = positions[pi]!;
              const py: number = positions[pi + 1]!;
              const pz: number = positions[pi + 2]!;
              const qx: number = positions[pj]!;
              const qy: number = positions[pj + 1]!;
              const qz: number = positions[pj + 2]!;
              largest = Math.max(
                largest, Math.abs(px), Math.abs(py), Math.abs(pz),
                Math.abs(qx), Math.abs(qy), Math.abs(qz),
              );
              point.set(key, [
                sectionCoordinate(px, qx, w),
                sectionCoordinate(py, qy, w),
                sectionCoordinate(pz, qz, w),
              ]);
            }
            if (nodeCount === 0) {
              n0 = key;
              descending = fromAbove;
            } else n1 = key;
            ++nodeCount;
          }
          // The section follows the plane normal crossed with the face normal.
          // In face order it starts on the descending edge and ends on the
          // ascending one. The half-open side test already gives that order.
          if (nodeCount === 2)
            segments.push(descending ? [n0, n1] : [n1, n0]);
        }
        if (point.size === 0) return emptySection(station);
        const centre: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
          frame.origin,
          scale(n, station),
        );
        // Places round at the size of the crossed edges and of the centre
        // subtracted from them. Other parts of the mesh change neither.
        const near: number = weldDistance(Math.max(
          largest, Math.abs(centre[0]), Math.abs(centre[1]), Math.abs(centre[2]),
        ));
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
          (key: number): [number, number] => {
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
        const envelope: IOutlineEnvelope = encloseSectionChains(loops, bridge, near);
        const flags: string[] = [];
        if (dangling !== 0) {
          let broken: number = 0;
          for (const loop of loops) if (!loop.closed) ++broken;
          flags.push(`open: ${dangling} dangling crossings in ${broken} broken chains`);
        }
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
    if (admitted === undefined || requested.length === 0) return sections;
    for (let i: number = 1; i + 1 < sections.length; ++i) {
      const [p, c, q] = [
        sections[i - 1]!.extremes,
        sections[i]!.extremes,
        sections[i + 1]!.extremes,
      ];
      if (p === null || c === null || q === null) continue;
      for (const [k, [x, y]] of requested.entries()) {
        const jump: number =
          c[k]!.reach - midpoint(p[k]!.reach, q[k]!.reach);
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
    segments: readonly [number, number][],
    place: (key: number) => [number, number],
    near: number,
  ): IChainResult {
    const incident: Map<number, number[]> = new Map();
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
    function walk(start: number): void {
      const keys: number[] = [start];
      let node: number = start;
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

  /** Copy a section cut so caller mutations never alter a retained slot. */
  function cloneSectionCut(
    cut: IAutoMovieMeshSectionCut,
  ): IAutoMovieMeshSectionCut {
    return {
      station: cut.station,
      count: cut.count,
      loops: cut.loops.map(
        (loop: IAutoMovieMeshSectionChain): IAutoMovieMeshSectionChain => ({
          points: loop.points.map(([x, y]): [number, number] => [x, y]),
          closed: loop.closed,
        }),
      ),
      outer: cut.outer.map(
        (loop: IAutoMovieMeshSectionChain): IAutoMovieMeshSectionChain => ({
          points: loop.points.map(([x, y]): [number, number] => [x, y]),
          closed: loop.closed,
        }),
      ),
      extremes:
        cut.extremes === null
          ? null
          : cut.extremes.map(
              (
                extreme: IAutoMovieMeshExtract.IExtreme,
              ): IAutoMovieMeshExtract.IExtreme => ({
                point: [extreme.point[0], extreme.point[1], extreme.point[2]],
                reach: extreme.reach,
              }),
            ),
      flags: cut.flags.slice(),
    };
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
}
