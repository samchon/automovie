import type { IHumanVerdictWatered } from "./IHumanVerdictWatered";

/**
 * Whether a params' water names a surface: a height, or a water with one.
 */
export function humanVerdictSurface(
  water: IHumanVerdictWatered["water"],
): boolean {
  return (
    typeof water === "number" ||
    (water !== undefined && water.surface !== undefined)
  );
}
