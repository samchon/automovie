import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/**
 * The frame of a face that looks along `+Z`: its `+Y` runs out of the face and its `+X` over
 * it.
 *
 * @param angle Degrees from the model's `+X` toward its `+Y` that the frame's `+X` lies at.
 */
export function facingAhead(angle: IStandingBodies.Measure): IStandingBodies.Turn {
  const sine: IStandingBodies.Measure = M.times(Math.SQRT1_2, M.sine(M.times(0.5, angle)));
  const cosine: IStandingBodies.Measure = M.times(
    Math.SQRT1_2,
    M.cosine(M.times(0.5, angle)),
  );
  return [cosine, sine, sine, cosine];
}
