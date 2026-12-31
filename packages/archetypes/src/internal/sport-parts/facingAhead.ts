import type { IStandingBodies } from "../part-templates/IStandingBodies";

/**
 * The frame of a face that looks along `+Z`: its `+Y` runs out of the face and its `+X` over
 * it.
 *
 * @param angle Degrees from the model's `+X` toward its `+Y` that the frame's `+X` lies at.
 */
export function facingAhead(angle: IStandingBodies.Measure): IStandingBodies.ITurns {
  return { turns: [{ axis: "z", degrees: angle }, { axis: "x", degrees: 90 }] };
}
