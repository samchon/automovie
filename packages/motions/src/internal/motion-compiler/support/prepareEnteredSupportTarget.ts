import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { IDENTITY } from "../../reference-frames/IDENTITY";
import { UP } from "../../reference-frames/UP";
import { prepareExternalHumanFrame } from "../../reference-frames/prepareExternalHumanFrame";

/**
 * State where a part touches as the action is entered, on what bears it.
 *
 * The frame's origin is the part's bearing point and its +Y faces the part. A
 * part on the ground that lies level within the contact attitude tolerance bears
 * on the level ground. On a prop or a person the place rides it, at the constant
 * offset it has from it at the entry.
 *
 * @param context The performer's displayed entry.
 * @param frame The part's bearing frame on its bone.
 * @param support What bears the part.
 */
export function prepareEnteredSupportTarget(
  context: IAutoMovieMotionHumanActionContext,
  frame: IAutoMovieHumanoidSurfaces.IFrame,
  support: IAutoMovieMotionHumanPreparedContact["support"],
): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
  const bone: IAutoMovieResolvedBone = preparePoseBones(context.body)(
    context.entry.pose,
  )[AutoMovieCoreBoneIndex[frame.bone]]!;
  const outward: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, frame.normal),
    -1,
  );
  const level: boolean =
    support.kind === "ground" && outward.y >= LEVEL;
  const world: IAutoMovieRigidTransform = {
    position: AutoMovieCoreVector3.add(
      bone.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, frame.point),
    ),
    rotation: level
      ? IDENTITY
      : AutoMovieCoreMath.rotationBetween(UP, outward),
  };
  if (support.kind === "ground")
    return { success: true, value: { type: "world", transform: world } };
  const of: IAutoMovieMotionFrameTarget =
    support.kind === "prop"
      ? support.point === undefined
        ? { type: "root", entity: support.subject }
        : { type: "site", entity: support.subject, site: support.point }
      : "region" in support && support.region !== undefined
        ? { type: "site", entity: support.subject, site: support.region }
        : { type: "link", entity: support.subject, link: support.bone };
  const entered: ReturnType<
    ReturnType<typeof prepareExternalHumanFrame>["at"]
  > = prepareExternalHumanFrame(context, of).at(0);
  if (!entered.success) return entered;
  return {
    ...entered,
    value: {
      type: "offset",
      of,
      transform: AutoMovieCoreRigidTransform.prepareRelative(entered.value)(
        world,
      ),
    },
  };
}

/** The least rise of a contact normal read as level ground. */
const LEVEL: number = Math.cos(
  (AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
);
