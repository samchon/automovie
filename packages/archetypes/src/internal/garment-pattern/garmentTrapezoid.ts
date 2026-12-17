import type {
  IAutoMovieGarmentPanel,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { AutoMovieArchetypePattern } from "../../garment/AutoMovieArchetypePattern";
import { garmentPattern } from "./garmentPattern";
import { garmentPatternError } from "./garmentPatternError";

export function garmentTrapezoid(
  blocks: readonly AutoMovieArchetypePattern.IBlock[],
): IAutoMovieResult<AutoMovieArchetypePattern.ILayout, IAutoMovieGeometryError, null> {
  const panels: IAutoMovieGarmentPanel[] = [];
  const errors: IAutoMovieGeometryError[] = [];
  for (const block of blocks) {
    const { id, waist, ease, length, hem, allowance, grain, dart } = block;
    const sewn: number = waist + ease;
    const width: number = sewn + (dart?.intake ?? 0);
    if (
      ![waist, sewn, width, hem, length].every((n: number): boolean => n > 0 && Number.isFinite(n))
    )
      errors.push(garmentPatternError(id + ".dimensions", block, "positive finite body, finished and flat measurements"));
    if (
      dart &&
      !(dart.intake > 0 &&
      dart.intake < width &&
      dart.depth > 0 &&
      dart.depth < length)
    )
      errors.push(garmentPatternError(id + ".dart", dart, "positive intake and depth inside the block"));
    const a: IAutoMovieVector2 = { x: -hem / 2, y: 0 };
    const b: IAutoMovieVector2 = { x: hem / 2, y: 0 };
    const c: IAutoMovieVector2 = { x: width / 2, y: length };
    const d: IAutoMovieVector2 = { x: -width / 2, y: length };
    panels.push({
      id,
      grain,
      edges: [
        { id: "hem", opening: "hem", points: [a, b], allowance },
        { id: "right", points: [b, c], allowance },
        { id: "waist", opening: "waist", points: [c, d], allowance },
        { id: "left", points: [d, a], allowance },
      ],
      darts: dart
        ? [
            {
              edge: "waist",
              from: sewn / (2 * width),
              to: 1 - sewn / (2 * width),
              apex: { x: 0, y: length - dart.depth },
            },
          ]
        : [],
    });
  }
  return errors.length
    ? { success: false, value: null, errors }
    : garmentPattern({ panels });
}
