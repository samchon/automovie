import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IGarmentDrawing } from "./IGarmentDrawing";
import { fitGarmentTangents } from "./fitGarmentTangents";

/**
 * Find one point from the ones before it, with NaN where lines never meet.
 *
 * FreeSewing 8a8de5a271 (MIT), `packages/core/src/point.mjs`, `shift`,
 * `shiftTowards`, `shiftFractionTowards` and `rotate`, and `utils.mjs`,
 * `beamsIntersect`, in a chart whose `Y` points up.
 */
export function constructGarmentPoint(
  construction: Exclude<
    IAutoMovieGarmentDeclaration.Construction,
    | IAutoMovieGarmentDeclaration.IConstruction.ICross
    | IAutoMovieGarmentDeclaration.IConstruction.IAlong
  >,
  { point, read }: Pick<IGarmentDrawing, "point" | "read">,
): IAutoMovieVector2 {
  switch (construction.type) {
    case "point":
      return { x: read(construction.x), y: read(construction.y) };
    case "shift": {
      const from: IAutoMovieVector2 = point(construction.from);
      const angle: number = read(construction.degrees) * Math.PI / 180;
      const length: number = read(construction.length);
      return {
        x: from.x + length * Math.cos(angle),
        y: from.y + length * Math.sin(angle),
      };
    }
    case "toward": {
      const { fraction, length } = construction;
      const from: IAutoMovieVector2 = point(construction.from);
      const to: IAutoMovieVector2 = point(construction.to);
      const x: number = to.x - from.x;
      const y: number = to.y - from.y;
      const share: number = fraction === undefined
        ? read(length!) / Math.hypot(x, y)
        : read(fraction);
      return { x: from.x + share * x, y: from.y + share * y };
    }
    case "rotate": {
      const from: IAutoMovieVector2 = point(construction.point);
      const about: IAutoMovieVector2 = point(construction.about);
      const angle: number = read(construction.degrees) * Math.PI / 180;
      const x: number = from.x - about.x;
      const y: number = from.y - about.y;
      return {
        x: about.x + x * Math.cos(angle) - y * Math.sin(angle),
        y: about.y + x * Math.sin(angle) + y * Math.cos(angle),
      };
    }
    case "meet": {
      const [a, b] = construction.a.map(point) as [IAutoMovieVector2, IAutoMovieVector2];
      const [c, d] = construction.b.map(point) as [IAutoMovieVector2, IAutoMovieVector2];
      const r: IAutoMovieVector2 = { x: b.x - a.x, y: b.y - a.y };
      const s: IAutoMovieVector2 = { x: d.x - c.x, y: d.y - c.y };
      const t: number =
        ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / (r.x * s.y - r.y * s.x);
      return { x: a.x + t * r.x, y: a.y + t * r.y };
    }
    case "clamp": {
      const { axis, minimum, maximum } = construction;
      const at: IAutoMovieVector2 = point(construction.point);
      const low: number = minimum === undefined ? -Infinity : read(minimum);
      const high: number = maximum === undefined ? Infinity : read(maximum);
      return { ...at, [axis]: low <= high ? Math.min(Math.max(at[axis], low), high) : NaN };
    }
    case "tangent": {
      const { start, end, guess } = construction;
      return fitGarmentTangents(
        point(construction.from),
        point(construction.to),
        start === undefined ? null : read(start),
        end === undefined ? null : read(end),
        guess ?? [0.5, 0],
      );
    }
  }
}
