import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { BaseRopeTranslationMotion as Motion } from "./BaseRopeTranslationMotion";
import {
  HUMAN_BASE_ROPE_TRANSLATION_VELOCITY as VELOCITY,
} from "./HUMAN_BASE_ROPE_TRANSLATION_VELOCITY";

/** Bind a prop motion and its exact horizontal velocity to the same inputs. */
export function prepareBaseRopeTranslation(
  props: IAutoMovieMotionHumanBase.IRopeTranslation,
): Motion {
  const { frame, velocity } = props;
  if (!Number.isFinite(velocity.x) || velocity.y !== 0 || !Number.isFinite(velocity.z))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "velocity", value: velocity,
      reason: "a translating rope requires finite world velocity in the floor plane",
      fix: "give metres per second along X and Z, with zero Y",
    });
  const { position, rotation } = frame;
  const norm: number = Math.hypot(
    rotation.x,
    rotation.y,
    rotation.z,
    rotation.w,
  );
  if (!Object.values(position).every(Number.isFinite) || !(norm > 0 && Number.isFinite(norm)))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "frame", value: frame,
      reason: "the anchor requires a finite frame with a nonzero rotation quaternion",
      fix: "give the prop's world frame at film time zero",
    });
  const origin: IAutoMovieVector3 = { ...position };
  const turn = Object.freeze(AutoMovieEngineQuaternion.normalize(rotation));
  const rate: IAutoMovieVector3 = Object.freeze({ ...velocity });
  const read: Motion = (film): IAutoMovieRigidTransform => ({
    position: AutoMovieEngineVector3.addScaled(origin, rate, film),
    rotation: turn,
  });
  return Object.freeze(Object.assign(read, { [VELOCITY]: rate }));
}
