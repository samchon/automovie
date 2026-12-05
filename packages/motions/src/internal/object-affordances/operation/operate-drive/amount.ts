import type { IAutoMovieMotionHumanOperateDrive } from "@automovie/interface";

/**
 * A mechanism's signed amount in its articulation's unit: a button's press
 * and a slider's travel in metres (a button's 0.005 when absent, as `operate`
 * presses it), a knob's turn and a hinge's swing in degrees.
 * Parameter mechanism: The mechanism, not an insertion.
 * Returns: The amount.
 */
export function amount(
  mechanism: IAutoMovieMotionHumanOperateDrive.IAmountMechanism,
): number {
  switch (mechanism.kind) {
    case "button":
      return mechanism.travel ?? 0.005;
    case "knob":
      return mechanism.turn;
    case "slider":
      return mechanism.travel;
    case "hinge":
      return mechanism.swing;
  }
}
