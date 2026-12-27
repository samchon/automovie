import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

/**
 * Check the measures of the jaw in a stored skin.
 *
 * A number in a file can be out of its range or too large for a double, also where
 * the file's own digest holds.
 */
export function admitStoredHumanJaw(jaw: IAutoMovieHumanPreparedSkinJaw): void {
  const positive: number[] = [
    jaw?.reach,
    jaw?.maximum,
    jaw?.travel,
    jaw?.diameter,
    jaw?.flexionLimit,
  ];
  const least: number[] = [
    jaw?.lateral,
    jaw?.protrusion,
    jaw?.neutral,
    jaw?.minimumDistance,
  ];
  if (
    !positive.every((value) => value > 0 && value < Infinity) ||
    !least.every((value) => value >= 0 && value < Infinity) ||
    !(Math.abs(jaw.phase) <= Math.PI) ||
    jaw.flexionLimit > 90
  )
    throw new Error("Invalid jaw measurement");
}
