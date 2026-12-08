import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { EQUINE_LATERAL } from "./EQUINE_LATERAL";

/**
 * A rigid motion: a pitch and a roll about a pivot, then a shift.
 * @param pitch Degrees about the heading's +X through the pivot: positive
 * raises a forward point.
 * @param roll Degrees about the heading's +Z through the pivot: positive
 * raises the left (+X) side.
 * @param pivot The point both turns are about, metres.
 * @param shift The translation after the turns, metres.
 * @param heading The frame whose X and Z the turns are about, such as a
 * stance's yaw after a spin; the base model's own axes when absent.
 * @returns The motion.
 */
export function turnEquineBodyPose(
  pitch: number,
  roll: number,
  pivot: IAutoMovieVector3,
  shift: IAutoMovieVector3,
  heading?: IAutoMovieQuaternion,
): AutoMovieArchetypeFrame.IMotion {
  const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(roll),
    AutoMovieEngineQuaternion.prepareAxisAngle(EQUINE_LATERAL)(-pitch),
  );
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    heading === undefined
      ? local
      : AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(heading, local),
          AutoMovieEngineQuaternion.inverse(heading),
        ),
  );
  return {
    rotation,
    translation: AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.subtract(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(rotation, pivot),
      ),
      shift,
    ),
  };
}
