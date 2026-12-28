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
import { meshOf } from "../mesh-building/meshOf";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { triangulatePlanarGraph } from "../planar-triangulation/triangulatePlanarGraph";
import type { IDrawnLoop } from "../section-form/IDrawnLoop";
import { divideLoftColumns } from "../section-form/divideLoftColumns";
import { prepareDrawnLoop } from "../section-form/prepareDrawnLoop";
import { readSectionFrame } from "../section-form/readSectionFrame";
import { frameConstructionViews } from "../solid-construction/frameConstructionViews";
import type { ISweepPlace } from "../sweep-form/ISweepPlace";
import type { ISweepRow } from "../sweep-form/ISweepRow";
import { divideSweepRows } from "../sweep-form/divideSweepRows";
import { add, dot, scale, subtract } from "../vectors/vector3";

/**
 * Mesh a loft while optionally omitting authorized internal end caps, enforcing shared
 * seam boundary sample phases, and applying a C1 Hermite transition strictly inside an
 * editable strip adjacent to the seam ring.
 *
 * Geometry at stations outside `[endStation - strip, endStation]` (or `[startStation,
 * startStation + strip]`) is evaluated identically to the unmodified loft.
 */
export function meshLoftWithSeam(
  loft: IAutoMovieConstructionLoft,
  options: {
    /** Stations at which internal end caps are intentionally removed across a through seam. */
    readonly omitCapsAt?: ReadonlySet<number>;
    /** Optional per-loop shared ring phase overrides (sorted ascending in `[0, 1)`). */
    readonly loopPhases?: ReadonlyMap<string, readonly number[]>;
    /**
     * Optional Hermite slope adjustment confined strictly to `[station - strip, station]`
     * (for `"last"`) or `[station, station + strip]` (for `"first"`).
     */
    readonly stripBlend?: {
      readonly loopName: string;
      readonly end: "first" | "last";
      readonly strip: number;
      /** Desired 2D slope `(dx/ds, dy/ds)` at the end ring for a given phase, in metres per metre. */
      readonly targetSlope2D: (phase: number) => IAutoMovieVector2;
    };
    /** Optional UV policy (`"continuous"` aligns V continuously by station; `"split"` uses local `[0, 1]`). */
    readonly uvMode?: "split" | "continuous";
  },
): IAutoMovieMesh {
  const axisResult = frameConstructionViews(loft.axis);
  if (!axisResult.success) {
    throw new RangeError(
      axisResult.errors[0]?.reason ?? `Invalid axis on loft "${loft.name}".`,
    );
  }
  const axis = axisResult.value;
  const deviation: number = DRAWN_DEVIATION / 2;
  const round: boolean = loft.axis.type === "curved" || loft.axis.type === "jointed";
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const rims: Map<number, IRim> = new Map();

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
    const phases: readonly number[] =
      overriddenPhases !== undefined && overriddenPhases.length >= 3
        ? overriddenPhases
        : divideLoftColumns(
            drawn,
            marks.flatMap((at, mark) => (tips.has(at) ? [] : [mark])),
            deviation,
          );

    const blend =
      options.stripBlend && options.stripBlend.loopName === loop.name
        ? options.stripBlend
        : undefined;
    const endStation: number =
      blend?.end === "first" ? marks[0]! : marks.at(-1)!;
    const stripLimit: number = blend
      ? blend.end === "first"
        ? endStation + blend.strip
        : endStation - blend.strip
      : endStation;

    const lines: ((station: number) => IAutoMovieVector2)[] = phases.map(
      (phase: number): ((station: number) => IAutoMovieVector2) => {
        const baseLine = drawn.line(phase);
        if (!blend || blend.strip <= 0) return baseLine;
        const s0: number = blend.end === "first" ? endStation : stripLimit;
        const s1: number = blend.end === "first" ? stripLimit : endStation;
        const span: number = s1 - s0;
        if (span <= 0) return baseLine;
        const h: number = Math.min(1e-5, span * 1e-3);
        const pStart: IAutoMovieVector2 = baseLine(s0);
        const pEnd: IAutoMovieVector2 = baseLine(s1);
        const pStartNext: IAutoMovieVector2 = baseLine(s0 + h);
        const pEndPrev: IAutoMovieVector2 = baseLine(s1 - h);
        const slopeStart: IAutoMovieVector2 =
          blend.end === "first"
            ? blend.targetSlope2D(phase)
            : { x: (pStartNext.x - pStart.x) / h, y: (pStartNext.y - pStart.y) / h };
        const slopeEnd: IAutoMovieVector2 =
          blend.end === "last"
            ? blend.targetSlope2D(phase)
            : { x: (pEnd.x - pEndPrev.x) / h, y: (pEnd.y - pEndPrev.y) / h };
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
      },
    );

    const outlineAt = (at: number): IAutoMovieVector2[] =>
      lines.map((line) => tips.get(at) ?? line(at));

    const effectiveMarks: number[] = blend && blend.strip > 0
      ? [...new Set([...marks, stripLimit])].sort((a, b) => a - b)
      : [...marks];
    // Add intermediate rows inside the editable strip when blending so G1 curvature is resolved.
    const rowMarks: number[] =
      blend && blend.strip > 0
        ? [
            ...new Set([
              ...effectiveMarks,
              blend.end === "first"
                ? endStation + blend.strip * 0.25
                : endStation - blend.strip * 0.25,
              blend.end === "first"
                ? endStation + blend.strip * 0.5
                : endStation - blend.strip * 0.5,
              blend.end === "first"
                ? endStation + blend.strip * 0.75
                : endStation - blend.strip * 0.75,
            ]),
          ].sort((a, b) => a - b)
        : effectiveMarks;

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
    let before: number[] = [];

    for (const [r, { at, place: { loops: [outline] }, loops: [points] }] of rows.entries()) {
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
      const tip: number = closed ? write(points![0]!, 0, vCoord) : 0;
      const ring: number[] = points!.map((point, j) =>
        closed ? tip : write(point, phases[j]!, vCoord),
      );
      const last: boolean = r === rows.length - 1;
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
          const [a, b, c, d] = [before[j]!, before[k]!, ring[j]!, ring[k]!];
          for (const face of forward
            ? [
                [a, b, c],
                [b, d, c],
              ]
            : [
                [a, c, b],
                [b, c, d],
              ]) {
            if (new Set(face).size === 3) indices.push(...face);
          }
        }
      }
      before = ring;
    }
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

  const baseMesh: IAutoMovieMesh = meshOf(positions, indices);
  const withUvs: IAutoMovieMesh = {
    ...baseMesh,
    uvs: new Float32Array(uvs),
  };
  return creaseMesh(withUvs);
}

interface IRim {
  readonly points: AutoMovieVector2Tuple[];
  readonly vertices: number[];
  readonly edges: [number, number][];
}

function hasStation(set: ReadonlySet<number>, station: number): boolean {
  for (const s of set) {
    if (Math.abs(s - station) <= 1e-9) return true;
  }
  return false;
}
