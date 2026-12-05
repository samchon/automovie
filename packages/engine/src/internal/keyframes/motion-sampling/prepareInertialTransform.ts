import {
  IAutoMovieTransform,
  type IAutoMovieQuaternion,
  type IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { prepareDecay } from "./prepareDecay";
import { prepareInertialRotation } from "./prepareInertialRotation";

/**
 * Prepare a rigid frame to carry its motion into a new path at a cut.
 *
 * Capture the source's offset from the target and one-sided velocity
 * differences, then decay them by {@link prepareInertializeOffset}. This is
 * the rigid counterpart of {@link prepareInertializePose} when no clinical
 * angles need
 * decoding. Evaluate the returned function at the elapsed second with the
 * target frame at that second. It reads no other times and copies the
 * target's scale.
 *
 * @param source The displayed frame one step before and exactly at the cut.
 * @param target The incoming frame at the cut and one step after it.
 * @param step Common difference step in seconds, positive.
 * @param duration Requested decay in seconds, positive.
 * @param through Whether to keep bounded follow-through for the full
 *   duration.
 * @returns A sampler of the offset applied to a live target frame.
 * @throws {RangeError} If the difference step or duration is not positive.
 */
export function prepareInertialTransform(
  source: readonly [before: IAutoMovieTransform, cut: IAutoMovieTransform],
  target: readonly [cut: IAutoMovieTransform, after: IAutoMovieTransform],
  step: number,
  duration: number,
  through: boolean = false,
): (t: number, frame: IAutoMovieTransform) => IAutoMovieTransform {
  const [earlier, from] = source;
  const [to, later] = target;
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    from.translation,
    to.translation,
  );
  const v: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.subtract(from.translation, earlier.translation),
      AutoMovieEngineVector3.subtract(later.translation, to.translation),
    ),
    1 / step,
  );
  const rotation: (
    t: number,
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieQuaternion =
    prepareInertialRotation(
      [earlier.rotation, from.rotation],
      [to.rotation, later.rotation],
      step,
      duration,
      through,
    );
  const decay: (t: number) => IAutoMovieVector3 = prepareDecay(
    x,
    v,
    duration,
    through,
  );
  return (t: number, frame: IAutoMovieTransform): IAutoMovieTransform => ({
    translation: AutoMovieEngineVector3.add(frame.translation, decay(t)),
    rotation: rotation(t, frame.rotation),
    scale: { ...frame.scale },
  });
}
