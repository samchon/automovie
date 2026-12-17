import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import type { GarmentCoordinateReader } from "./GarmentCoordinateReader";
import { createGarmentError } from "./createGarmentError";

/** Refuse each figure outside the range its family states. */
export function checkGarmentLimits(
  declaration: Pick<IAutoMovieGarmentDeclaration, "name">,
  limits: readonly IAutoMovieGarmentLimit[],
  read: GarmentCoordinateReader,
): IAutoMovieArchetypeError[] {
  return limits.flatMap((limit) => {
    const { path, above, below, minimum, maximum, reason } = limit;
    const value: number = read(limit.value);
    if (
      Number.isFinite(value) &&
      (above === undefined || value > above) &&
      (below === undefined || value < below) &&
      (minimum === undefined || value >= minimum) &&
      (maximum === undefined || value <= maximum)
    )
      return [];
    const lower: number = Math.max(above ?? -Infinity, minimum ?? -Infinity);
    const upper: number = Math.min(below ?? Infinity, maximum ?? Infinity);
    const left: boolean = lower === above;
    const right: boolean = upper === below;
    return [
      createGarmentError(
        declaration,
        path,
        value,
        `${path} of ${value} does not fit: ${reason}`,
        undefined,
        {
          kind: "range",
          minimum: lower === -Infinity ? null : lower,
          maximum: upper === Infinity ? null : upper,
          unit: "",
          ...(left || right
            ? { open: left && right ? "both" : left ? "minimum" : "maximum" }
            : {}),
        },
      ),
    ];
  });
}
