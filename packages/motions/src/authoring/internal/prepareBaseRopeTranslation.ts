import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

type Motion = NonNullable<IAutoMovieMotionHumanProp["motion"]>;

const VELOCITY = Symbol("rope translation velocity");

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
  const norm: number = Math.hypot(rotation.x, rotation.y, rotation.z, rotation.w);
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

/** Only the prepared affine motion certifies translation between film times. */
export function readBaseRopeTranslation(motion: Motion | undefined): IAutoMovieVector3 | undefined {
  return (motion as (Motion & { [VELOCITY]?: IAutoMovieVector3 }) | undefined)?.[VELOCITY];
}
