import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { UP } from "../../reference-frames/UP";
import { prepareExternalHumanFrame } from "../../reference-frames/prepareExternalHumanFrame";
import type { SupportTarget } from "./SupportTarget";

/**
 * Fix a frame on the performer's own body to the bone that carries it.
 *
 * The frame is read on the entry posture and kept in that bone's frame, so it
 * follows the bone through the postures the support passes.
 */
export function bindSelfSupport(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  target: SupportTarget,
): IAutoMovieResult<ISelfSupportPlace, IAutoMovieMotionError, null> {
  const bone: AutoMovieHumanoidBone | undefined = boneOf(target);
  if (bone === undefined)
    return refuseHumanMotion(
      {
        kind: "parameter",
        axis,
        value: target,
        performer: context.subject,
        reason: "no bone of the performer carries this frame",
        fix: "name a bone, a region or a limb place of the performer",
      },
      context.offset,
    );
  const frame: ReturnType<
    ReturnType<typeof prepareExternalHumanFrame>["at"]
  > = prepareExternalHumanFrame(
    context,
    target as Parameters<typeof prepareExternalHumanFrame>[1],
  ).at(0);
  if (!frame.success) return frame;
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const carrier: IAutoMovieResolvedBone = preparePoseBones(body)(
    prepareResolveHumanPosture(body)(entry.posture).pose,
  )[AutoMovieCoreBoneIndex[bone]]!;
  const local: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareRelative({
      position: carrier.worldPosition,
      rotation: carrier.worldRotation,
    })(frame.value);
  return {
    ...frame,
    value: {
      bone,
      point: local.position,
      normal: AutoMovieCoreQuaternion.rotateVector(local.rotation, UP),
    },
  };

  /** The bone under a frame and every frame it is stated from. */
  function boneOf(target: SupportTarget): AutoMovieHumanoidBone | undefined {
    let node: SupportTarget = target;
    while ("of" in node && "type" in node.of) node = node.of;
    if (
      (node.type !== "link" &&
        node.type !== "segment" &&
        node.type !== "site" &&
        node.type !== "place") ||
      (node.entity !== undefined && node.entity !== context.subject)
    )
      return undefined;
    if (node.type === "site")
      return context.body.surfaces.regions[
        node.site as AutoMovieHumanoidRegion
      ]?.bone;
    if (node.type === "place")
      switch (node.name) {
        case "aboveKnee":
          return node.side === undefined ? undefined : `${node.side}UpperLeg`;
        case "presented":
          return node.side === undefined ? undefined : `${node.side}LowerArm`;
        case "behindHead":
        case "chinOnFists":
          return "head";
        case "hipSeat":
          return "hips";
        case "ahead":
        case "boxCarry":
        case "carry":
        case "clasp":
        case "desk":
        case "floor":
        case "hang":
        case "lap":
        case "shoulder":
        default:
          return undefined;
      }
    return node.link as AutoMovieHumanoidBone;
  }
}

/** A place on a bone of the performer. */
interface ISelfSupportPlace {
  /** The bone that carries it. */
  bone: AutoMovieHumanoidBone;

  /** Its position in the bone's rest frame, metres. */
  point: IAutoMovieVector3;

  /** The outward normal there, in the same frame. */
  normal: IAutoMovieVector3;
}
