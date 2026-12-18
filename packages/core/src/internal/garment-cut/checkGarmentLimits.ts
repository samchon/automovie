import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import { createGarmentError } from "./createGarmentError";

/** Refuse each figure outside the range its family states. */
export function checkGarmentLimits(
  declaration: Pick<IAutoMovieGarmentDeclaration, "name">,
  limits: readonly IAutoMovieGarmentLimit[],
  read: (value: IAutoMovieGarmentLimit["value"]) => number,
  figures: Readonly<Record<string, number>> = {},
): IAutoMovieArchetypeError[] {
  // A name reads the figure it names.
  const bound = (value: IAutoMovieGarmentDeclaration.Amount | undefined): number | undefined =>
    typeof value === "string" ? figures[value] ?? NaN : value;
  return limits.flatMap((limit) => {
    const { path, reason } = limit;
    // The references refuse a bound that names no figure.
    if ([limit.above, limit.below, limit.minimum, limit.maximum].some((one) =>
      typeof one === "string" && !Object.hasOwn(figures, one)))
      return [];
    const above: number | undefined = bound(limit.above);
    const below: number | undefined = bound(limit.below);
    const minimum: number | undefined = bound(limit.minimum);
    const maximum: number | undefined = bound(limit.maximum);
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
