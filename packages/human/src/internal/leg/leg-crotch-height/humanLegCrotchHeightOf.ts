import type { IHumanLegCrotchHeight } from "../IHumanLegCrotchHeight";

/**
 * The crotch height.
 *
 * @param input The inseam and the lateral malleolus height.
 * @returns Crotch height above the floor, calibration mm.
 * @throws {Error} When either input is not positive.
 */
export function humanLegCrotchHeightOf(
  input: IHumanLegCrotchHeight.IInput,
): number {
  if (input.inseam <= 0 || input.ankleHeight <= 0)
    throw new Error(
      "The crotch height needs a positive inseam and ankle height",
    );

  // The inseam ends at the outer ankle point, not at the floor.
  return input.inseam + input.ankleHeight;
}
