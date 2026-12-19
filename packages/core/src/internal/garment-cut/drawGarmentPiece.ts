import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieVector2,
} from "@automovie/interface";

import { sameModelValue } from "../model-compiler/sameModelValue";
import type { IGarmentDrawing } from "./IGarmentDrawing";
import { bendGarmentCurve } from "./bendGarmentCurve";
import { constructGarmentPoint } from "./constructGarmentPoint";
import { crossGarmentCurve } from "./crossGarmentCurve";
import { listGarmentBends } from "./listGarmentBends";
import { readGarmentFigure } from "./readGarmentFigure";
import { walkGarmentCurve } from "./walkGarmentCurve";

/** Find a piece's points in order and bind its runs for sampling. */
export function drawGarmentPiece(
  piece: IAutoMovieGarmentDeclaration.IPiece,
  unknowns: Readonly<Record<string, number>>,
): IGarmentDrawing {
  type Point = IAutoMovieGarmentDeclaration.Point;
  type Curve = IAutoMovieGarmentDeclaration.ICurve;
  const points: Map<string, IAutoMovieVector2> = new Map();
  const crossings: Map<string, { curve: Curve; t: number }> = new Map();
  const point = (p: Point): IAutoMovieVector2 =>
    typeof p === "string"
      ? points.get(p) ?? { x: NaN, y: NaN }
      : { x: read(p.x), y: read(p.y) };
  const read = (figure: IAutoMovieGarmentDeclaration.Coordinate): number =>
    readGarmentFigure(figure, unknowns, point);
  const controls = (curve: Curve): IAutoMovieVector2[] =>
    [curve.from, ...listGarmentBends(curve), curve.to].map(point);
  for (const construction of piece.points ?? []) {
    if (construction.type !== "cross" && construction.type !== "along") {
      points.set(construction.id, constructGarmentPoint(construction, { point, read }));
      continue;
    }
    const row: IAutoMovieVector2[] = controls(construction.curve);
    const t: number =
      construction.type === "along"
        ? walkGarmentCurve(row, construction.fraction === undefined
          ? { length: read(construction.length!) }
          : { fraction: read(construction.fraction) })
        : construction.x !== undefined
          ? crossGarmentCurve(row, "x", read(construction.x))
          : crossGarmentCurve(row, "y", read(construction.y!));
    points.set(construction.id, bendGarmentCurve(row, t));
    crossings.set(construction.id, { curve: construction.curve, t });
  }
  /** Where an end of a run lies on the curve it follows. */
  function place(curve: Curve, end: Point): number {
    if (sameModelValue(end, curve.from)) return 0;
    if (sameModelValue(end, curve.to)) return 1;
    const crossing = typeof end === "string" ? crossings.get(end) : undefined;
    return crossing !== undefined && sameModelValue(crossing.curve, curve)
      ? crossing.t
      : NaN;
  }
  return {
    lost: Array.from(points).flatMap(([id, { x, y }]) =>
      Number.isFinite(x) && Number.isFinite(y) ? [] : [id]),
    point,
    read,
    run: (id) => {
      const index: number = piece.runs.findIndex((run) => run.id === id);
      const run: IAutoMovieGarmentDeclaration.IRun = piece.runs[index]!;
      const end: Point = piece.runs[(index + 1) % piece.runs.length]!.from;
      const a: IAutoMovieVector2 = point(run.from);
      const c: IAutoMovieVector2 = point(end);
      if (run.through) return [a, ...run.through.map(point), c];
      const steps: number = run.segments ?? 1;
      // FreeSewing's `Path.split` cuts a Bezier by its parameter, so a part
      // keeps the whole curve's shape.
      const row: IAutoMovieVector2[] = run.along
        ? controls(run.along)
        : [a, ...listGarmentBends(run).map(point), c];
      const [from, to]: [number, number] = run.along
        ? [place(run.along, run.from), place(run.along, end)]
        : [0, 1];
      return [
        a,
        ...Array.from({ length: steps - 1 }, (_, i) =>
          bendGarmentCurve(row, from + (to - from) * (i + 1) / steps)),
        c,
      ];
    },
  };
}
