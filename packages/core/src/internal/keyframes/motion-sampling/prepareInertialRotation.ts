import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity } from "../../rotation/quaternion/identity";
import { multiply } from "../../rotation/quaternion/multiply";
import { normalize } from "../../rotation/quaternion/normalize";
import { readRotationVectorExponential } from "../../rotation/readRotationVectorExponential";
import { length } from "../../vectors/vector3/length";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import { prepareDecay } from "./prepareDecay";
import { relativeRotationVector } from "./relativeRotationVector";

/**
 * Prepare the angular carry into a new rotation without moving its origin.
 *
 * Read both motions in the same world or parent-local frame. The shorter
 * rotation-vector offset and one-sided rate difference decay on
 * {@link prepareInertializeOffset}. The normalized result applies the offset before
 * the supplied live target rotation. Use {@link prepareInertialTransform} when
 * translation also carries.
 *
 * @param source Rotations one step before and exactly at the cut.
 * @param target Rotations at the cut and one step after it.
 * @param step Common difference step in seconds, positive.
 * @param duration Requested decay in seconds, positive.
 * @param through Whether to keep bounded follow-through for the full
 *   duration.
 * @returns A sampler of the offset applied to a live target rotation.
 * @throws {RangeError} If the difference step or duration is not positive.
 */
export function prepareInertialRotation(
  source: readonly [before: IAutoMovieQuaternion, cut: IAutoMovieQuaternion],
  target: readonly [cut: IAutoMovieQuaternion, after: IAutoMovieQuaternion],
  step: number,
  duration: number,
  through: boolean = false,
): (t: number, rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion {
  if (step <= 0) throw new RangeError("Inertialization needs a positive step");
  if (duration <= 0)
    throw new RangeError("Inertialization needs a positive duration");
  const [earlier, from] = source;
  const [to, later] = target;
  const x: IAutoMovieVector3 = relativeRotationVector(to, from);
  const v: IAutoMovieVector3 = scale(
    subtract(
      relativeRotationVector(earlier, from),
      relativeRotationVector(to, later),
    ),
    1 / step,
  );
  const decay: (t: number) => IAutoMovieVector3 = prepareDecay(
    x,
    v,
    duration,
    through,
  );
  return (
    t: number,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion => {
    const turn: IAutoMovieVector3 = decay(t);
    const angle: number = length(turn);
    const offset: IAutoMovieQuaternion =
      angle < 1e-12 ? identity() : readRotationVectorExponential(turn, angle);
    return normalize(multiply(offset, rotation));
  };
}
