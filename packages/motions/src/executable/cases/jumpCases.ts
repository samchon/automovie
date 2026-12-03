import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";

/*
 * E1 cuts a walking stride into a jump that lands 0.9 m ahead. Keep the
 * per-body capture visible until a prepared jump template can play that cut.
 * Parameter who: The swept body's name.
 * Returns: The refused capture for the selected body.
 */
export function jumpCases(who: string): IMotionCaptureCase[] {
  return [
    FamilyCaseKit.refused(
      `jump-e1-${who}`,
      "E1 requires a playable jump template that takes over from a walking cut and lands at a floor target.",
    ),
  ];
}
