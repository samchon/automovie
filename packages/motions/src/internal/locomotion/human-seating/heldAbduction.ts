import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HUMAN_ARM_SWING_SPAN } from "../../arm-trajectory/swing/HUMAN_ARM_SWING_SPAN";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { seatedAttachmentAbduction } from "./seatedAttachmentAbduction";

/**
 * Let a seated carrying arm out far enough for its attached solids to clear
 * the lap. The seated legs stay fixed while the upper arm turns. Only a
 * recorded single-hand grip fixes the prop relative to this hand alone.
 */
export function heldAbduction(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  seated: IAutoMovieMotionHumanPosture,
  entered: number,
  minimum: number,
): number {
  const { body, entry } = context;
  const subject: string | undefined = entry.holds[side];
  if (
    subject === undefined ||
    entry.holdSites?.[side] === undefined ||
    entry.holds[side === "left" ? "right" : "left"] === subject ||
    minimum >= HUMAN_ARM_SWING_SPAN
  ) return minimum;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const shapes: readonly IAutoMoviePhysicalShape[] = reader.prop.shapes ?? [];
  if (
    shapes.length === 0 ||
    reader.prop.fixed ||
    reader.prop.motion !== undefined
  )
    return minimum;

  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const handIndex: number = AutoMovieCoreBoneIndex[hand];
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    hand,
  ]);
  const attached: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareRelative(
      AutoMovieCoreRigidTransform.bone(read(entry.pose)[handIndex]!),
    )(reader.frame(entry.time));
  return seatedAttachmentAbduction(
    body, side, seated, { pose: attached, shapes }, entered, minimum,
  ) ?? minimum;
}
