import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionLoft,
  IAutoMovieMesh,
  IAutoMovieOrientedPlane,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { creaseMesh } from "../mesh-building/creaseMesh";
import { weldDistance } from "../mesh-topology/weldDistance";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { triangulatePlanarGraph } from "../planar-triangulation/triangulatePlanarGraph";
import type { IDrawnLine } from "../section-form/IDrawnLine";
import type { IDrawnLoop } from "../section-form/IDrawnLoop";
import { divideLoftColumns } from "../section-form/divideLoftColumns";
import { prepareDrawnLoop } from "../section-form/prepareDrawnLoop";
import { readSectionFrame } from "../section-form/readSectionFrame";
import type { ISweepPlace } from "../sweep-form/ISweepPlace";
import type { ISweepRow } from "../sweep-form/ISweepRow";
import { divideSweepRows } from "../sweep-form/divideSweepRows";
import { add, dot, scale, subtract } from "../vectors/vector3";
import { mergeAxisMarks } from "../view-loft-inputs/mergeAxisMarks";
import { checkSeamWalls } from "./checkSeamWalls";
import { prepareLoftAxes } from "./prepareLoftAxes";

/**
 * Mesh a loft while optionally omitting authorized internal end caps, enforcing shared
 * seam boundary sample phases, setting an end ring onto its neighbour and applying a C1
 * Hermite transition strictly inside the editable strip at either end.
 *
 * The wall outside the strips is that of the unmodified loft.
 *
 * @param axisOf The axes that the request has prepared.
 */
export function meshLoftWithSeam(
  loft: IAutoMovieConstructionLoft,
  options: {
    /** Stations at which internal end caps are intentionally removed across a through seam. */
    readonly omitCapsAt?: ReadonlySet<number>;
    /** Optional per-loop shared ring phase overrides (sorted ascending in `[0, 1)`). */
    readonly loopPhases?: ReadonlyMap<string, readonly number[]>;
    /** Ends of loops that a seam changes. The strips of one loop never overlap. */
    readonly ends?: readonly {
      readonly loop: string;
      readonly end: "first" | "last";
      /** Metres of station from the end within which `bend` may change the wall. */
      readonly strip: number;
      /** What the slope at the end changes by for a phase, in metres for each metre of station. */
      readonly bend?: ((phase: number) => IAutoMovieVector2) | undefined;
      /** The place that the end ring takes for a phase. */
      readonly onto?: ((phase: number) => IAutoMovieVector3) | undefined;
    }[];
    /** Optional UV policy (`"continuous"` aligns V continuously by station; `"split"` uses local `[0, 1]`). */
    readonly uvMode?: "split" | "continuous";
  },
  axisOf: ReturnType<typeof prepareLoftAxes> = prepareLoftAxes(),
): IAutoMovieMesh {
  // The proof of the seam has told the warnings of this axis already.
  const axisResult = axisOf(loft);
  if (!axisResult.success)
    throw new RangeError(axisResult.errors.map(({ reason }) => reason).join(" "));
  const axis = axisResult.value;
  const deviation: number = DRAWN_DEVIATION / 2;
  const round: boolean = loft.axis.type === "curved" || loft.axis.type === "jointed";
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const rims: Map<number, IRim> = new Map();
  const walls = options.ends?.some(({ bend, strip }) => bend && strip > 0)
    ? new Array<{ first: number; columns: number; rows: number }>()
    : undefined;

  const frameAt = (station: number): IAutoMovieOrientedPlane =>
    readSectionFrame(axis, station);
  const place = (
    at: number,
    outline: readonly IAutoMovieVector2[],
  ): ISweepPlace => {
    const frame: IAutoMovieOrientedPlane = frameAt(at);
    return {
      frame,
      loops: [outline],
      lift: ({ x, y }: IAutoMovieVector2): IAutoMovieVector3 =>
        add(frame.origin, add(scale(frame.x, x), scale(frame.y, y))),
    };
  };
  const write = (point: IAutoMovieVector3, u: number, v: number): number => {
    positions.push(point.x, point.y, point.z);
    uvs.push(u, v);
    return positions.length / 3 - 1;
  };

  for (const loop of loft.loops) {
    const drawn: IDrawnLoop | string = prepareDrawnLoop(loop);
    if (typeof drawn === "string") throw new RangeError(drawn);
    const { marks } = drawn;
    const tips: Map<number, IAutoMovieVector2> = new Map(
      loop.sections.flatMap(({ station, outline }) =>
        outline.length === 1
          ? [
              [
                station,
                { x: outline[0]!.point[0], y: outline[0]!.point[1] },
              ] as const,
            ]
          : [],
      ),
    );
    const turns: Set<number> = new Set(
      loop.sections
        .filter(({ outline }) => outline.length > 2)
        .map(({ outline }) =>
          Math.sign(
            measurePlanarArea(outline.map(({ point: [x, y] }) => ({ x, y }))),
          ),
        ),
    );
    const turn: number = turns.has(1) ? 1 : -1;
    const hole: boolean = loop.hole === true;

    const overriddenPhases: readonly number[] | undefined =
      options.loopPhases?.get(loop.name);
    const chosen: IDrawnLine[] = [];
    const phases: readonly number[] =
      overriddenPhases !== undefined && overriddenPhases.length >= 3
        ? overriddenPhases
        : divideLoftColumns(
            drawn,
            marks.flatMap((at, mark) => (tips.has(at) ? [] : [mark])),
            deviation,
            (_, column) => chosen.push(column.line),
          );

    const ends = options.ends?.filter((end) => end.loop === loop.name) ?? [];
    const strips = ends.flatMap(({ end, strip, bend }) => {
      if (!bend || strip <= 0) return [];
      const station: number = end === "first" ? marks[0]! : marks.at(-1)!;
      return [{ end, bend, s0: end === "first" ? station : station - strip, s1: end === "first" ? station + strip : station }];
    });

    const lines: ((station: number) => IAutoMovieVector2)[] = phases.map(
      (phase: number, index: number): ((station: number) => IAutoMovieVector2) => {
        // The strips of one loop never overlap, so both ends of each lie on the plain line.
        const own: IDrawnLine = chosen[index] ?? drawn.line(phase);
        return strips.reduce<(station: number) => IAutoMovieVector2>((baseLine, { end, bend, s0, s1 }) => {
          const span: number = s1 - s0;
          const pStart: IAutoMovieVector2 = own(s0);
          const pEnd: IAutoMovieVector2 = own(s1);
          const change: IAutoMovieVector2 = bend(phase);
          const bent = (station: number, share: number): IAutoMovieVector2 => {
            const { x, y } = own.slope(station);
            return { x: x + share * change.x, y: y + share * change.y };
          };
          const slopeStart: IAutoMovieVector2 = bent(s0, end === "first" ? 1 : 0);
          const slopeEnd: IAutoMovieVector2 = bent(s1, end === "first" ? 0 : 1);
          return (station: number): IAutoMovieVector2 => {
            if (station <= s0 || station >= s1) return baseLine(station);
            // Cubic Hermite interpolation confined strictly to (s0, s1).
            const t: number = (station - s0) / span;
            const t2: number = t * t;
            const t3: number = t2 * t;
            const h00: number = 2 * t3 - 3 * t2 + 1;
            const h10: number = (t3 - 2 * t2 + t) * span;
            const h01: number = -2 * t3 + 3 * t2;
            const h11: number = (t3 - t2) * span;
            return {
              x: h00 * pStart.x + h10 * slopeStart.x + h01 * pEnd.x + h11 * slopeEnd.x,
              y: h00 * pStart.y + h10 * slopeStart.y + h01 * pEnd.y + h11 * slopeEnd.y,
            };
          };
        }, own);
      },
    );

    const outlineAt = (at: number): IAutoMovieVector2[] =>
      lines.map((line) => tips.get(at) ?? line(at));

    // Rows at the quarters of each strip show how its wall bends. Those at the marks of the axis
    // show a bend that lies between two sections.
    const rowMarks: number[] = mergeAxisMarks(axis, [
      ...new Set([
        ...marks,
        ...strips.flatMap(({ s0, s1 }) => [s0, 0.75 * s0 + 0.25 * s1, 0.5 * (s0 + s1), 0.25 * s0 + 0.75 * s1, s1]),
      ]),
    ].sort((a, b) => a - b), deviation);
    const onto = (end: "first" | "last"): readonly IAutoMovieVector3[] | undefined => {
      const place = ends.find((candidate) => candidate.end === end && candidate.onto)?.onto;
      return place && phases.map(place);
    };

    const rows: ISweepRow[] = divideSweepRows(
      {
        round,
        marks: rowMarks,
        place: (at) => place(at, outlineAt(at)),
      },
      deviation,
    );
    const [first, second] = [rows[0]!.place.frame, rows[1]!.place.frame];
    const advance: number = dot(
      subtract(second.origin, first.origin),
      first.normal,
    );
    const forward: boolean = ((advance > 0) !== hole) === (turn === 1);
    const sMin: number = rows[0]!.at;
    const sMax: number = rows.at(-1)!.at;
    const sLen: number = sMax - sMin;
    const startOfWall = positions.length;
    let before: number[] = [];

    for (const [r, { at, place: { loops: [outline] }, loops: [own] }] of rows.entries()) {
      const last: boolean = r === rows.length - 1;
      const ownPoints: readonly IAutoMovieVector3[] = own!;
      const points: readonly IAutoMovieVector3[] =
        (r === 0 ? onto("first") : last ? onto("last") : undefined) ?? ownPoints;
      const [start] = outline!;
      const closed: boolean = outline!.every(
        ({ x, y }) => x === start!.x && y === start!.y,
      );
      const vCoord: number =
        options.uvMode === "continuous"
          ? at
          : sLen > 0
            ? (at - sMin) / sLen
            : 0;
      const tip: number = closed ? write(points[0]!, 0, vCoord) : 0;
      const ring: number[] = points.map((point, j) =>
        closed ? tip : write(point, phases[j]!, vCoord),
      );
      const omitCap: boolean =
        options.omitCapsAt !== undefined &&
        hasStation(options.omitCapsAt, at);
      if (!closed && !omitCap && (r === 0 || last)) {
        let rim: IRim | undefined = rims.get(at);
        if (!rim) rims.set(at, (rim = { points: [], vertices: [], edges: [] }));
        const base: number = rim.points.length;
        for (const [j, { x, y }] of outline!.entries()) {
          const next: number = base + ((j + 1) % ring.length);
          rim.points.push([x, y]);
          rim.vertices.push(ring[j]!);
          rim.edges.push(last === forward ? [base + j, next] : [next, base + j]);
        }
      }
      if (r > 0) {
        for (let j: number = 0; j < ring.length; ++j) {
          const k: number = (j + 1) % ring.length;
          const a: number = before[j]!;
          const b: number = before[k]!;
          const c: number = ring[j]!;
          const d: number = ring[k]!;
          if (forward) {
            if (a !== b && b !== c && c !== a) indices.push(a, b, c);
            if (b !== d && d !== c && c !== b) indices.push(b, d, c);
          } else {
            if (a !== c && c !== b && b !== a) indices.push(a, c, b);
            if (b !== c && c !== d && d !== b) indices.push(b, c, d);
          }
        }
      }
      before = ring;
    }
    walls?.push({
      first: startOfWall,
      columns: positions.length - startOfWall === 3 * rows.length * phases.length ? phases.length : 0,
      rows: rows.length,
    });
  }

  for (const [, { points, vertices, edges }] of rims) {
    const area: number = edges.reduce(
      (sum, [from, to]) =>
        sum +
        points[from]![0] * points[to]![1] -
        points[from]![1] * points[to]![0],
      0,
    );
    const cut = triangulatePlanarGraph(points, edges);
    if (area === 0 || cut.crossing) {
      throw new RangeError(
        cut.crossing
          ? `Cap outlines cross during seam meshing.`
          : `Cap outlines enclose zero area during seam meshing.`,
      );
    }
    const base: number = positions.length / 3;
    for (const vertex of vertices) {
      positions.push(
        positions[3 * vertex]!,
        positions[3 * vertex + 1]!,
        positions[3 * vertex + 2]!,
      );
      uvs.push(uvs[2 * vertex]!, uvs[2 * vertex + 1]!);
    }
    for (const [a, b, c] of cut.triangles) {
      indices.push(
        base + a,
        base + (area > 0 ? b : c),
        base + (area > 0 ? c : b),
      );
    }
  }

  const mesh = { positions, normals: null, uvs, indices, skin: null };
  if (walls) checkSeamWalls(mesh, walls);
  return creaseMesh(mesh);
}

interface IRim {
  readonly points: AutoMovieVector2Tuple[];
  readonly vertices: number[];
  readonly edges: [number, number][];
}

function hasStation(set: ReadonlySet<number>, station: number): boolean {
  for (const s of set) {
    if (Math.abs(s - station) <= weldDistance(Math.max(1, Math.abs(s)))) return true;
  }
  return false;
}
