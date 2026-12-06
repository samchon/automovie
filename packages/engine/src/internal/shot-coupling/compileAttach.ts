import {
  IAutoMovieClip,
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type IAutoMovieAttachment,
  type IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { AutoMovieEngineFilmTypes } from "../../film/AutoMovieEngineFilmTypes";
import { AutoMovieEngineSkeletonPose } from "../../kinematics/AutoMovieEngineSkeletonPose";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineTransform } from "../../math/AutoMovieEngineTransform";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";
import { IDENTITY_OFFSET } from "./IDENTITY_OFFSET";

export function compileAttach(
  props: AutoMovieEngineFilmTypes.ICompileAttachProps,
): IAutoMovieClip {
  const fps: number = props.fps ?? 30;
  // `performShot` rejects a zero-span coupling before it reaches here; this
  // precondition, the one `projectileTrajectory` enforces, keeps any other
  // caller from baking duplicate key times.
  if (props.duration <= 0)
    throw new RangeError(
      `attach follow duration must be > 0 seconds, but was ${props.duration}`,
    );
  // A rate that is not positive would bake no key (NaN), one key
  // pair (zero or negative), or never stop sampling (infinity).
  if (fps <= 0)
    throw new RangeError(`attach follow fps must be > 0, but was ${fps}`);
  const count: number = Math.max(1, Math.round(props.duration * fps));
  // Both endpoints are emitted, so the key count itself must be exact.
  if (count >= Number.MAX_SAFE_INTEGER)
    throw new RangeError(
      "attach follow key count exceeds the safe integer range",
    );
  const attachment: IAutoMovieAttachment = {
    parentBone: props.bone,
    offset:
      props.offset === undefined
        ? IDENTITY_OFFSET
        : AutoMovieEngineTransform.of(
            props.offset.position,
            props.offset.rotation,
          ),
  };
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand | undefined =
    props.poseResolution?.prepareBones([props.bone]);
  const boneAt: (pose: IAutoMoviePose) => IAutoMovieTransform =
    AutoMovieEngineSkeletonPose.prepareResolveAttachment(
      props.parentSkeleton,
      attachment,
      props.jointAxes,
      props.restFrames,
      demand,
    );
  const parentMotion: IAutoMovieMotion | undefined = props.parentMotion;
  const parentPoseAt: ((t: number) => IAutoMoviePose) | undefined =
    parentMotion === undefined
      ? undefined
      : AutoMovieEngineMotionSampling.prepareSamplePose(parentMotion);
  const restBone: IAutoMovieTransform | null =
    parentMotion === undefined
      ? boneAt({ skeleton: props.parentSkeleton.id, root: null, joints: [] })
      : null;

  const times: number[] = [];
  const pos: number[] = [];
  const rot: number[] = [];
  for (let i: number = 0; i <= count; ++i) {
    const t: number = props.start + (i / count) * props.duration;
    const local: IAutoMovieTransform =
      restBone ??
      boneAt(parentPoseAt!(t));
    const parentWorld: IAutoMovieTransform =
      props.parentTransformAt?.(t) ?? props.parentTransform;
    const worldPos: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      parentWorld.translation,
      AutoMovieEngineQuaternion.rotateVector(
        parentWorld.rotation,
        local.translation,
      ),
    );
    const worldRot: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      parentWorld.rotation,
      local.rotation,
    );
    times.push(t);
    pos.push(worldPos.x, worldPos.y, worldPos.z);
    rot.push(worldRot.x, worldRot.y, worldRot.z, worldRot.w);
  }
  return {
    id: `attach:${props.child}`,
    name: null,
    duration: props.shotDuration,
    loop: "none",
    tracks: [
      {
        channel: { kind: "node", node: props.child, path: "translation" },
        times,
        values: pos,
        interpolation: "linear",
      },
      {
        channel: { kind: "node", node: props.child, path: "rotation" },
        times,
        values: rot,
        interpolation: "linear",
      },
    ],
  };
}
