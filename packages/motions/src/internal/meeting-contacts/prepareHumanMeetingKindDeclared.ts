import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionMeetingRole,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTargetGridHeight } from "../target-grid/prepareHumanTargetGridHeight";
import type { IHumanMeetingKindDeclared } from "./IHumanMeetingKindDeclared";
import type { IHumanMeetingKindPivot } from "./IHumanMeetingKindPivot";
import { humanMeetingKindSite } from "./humanMeetingKindSite";
import { prepareHumanMeetingKindFacing } from "./prepareHumanMeetingKindFacing";

/**
 * The readers of one declared role.
 */
export function prepareHumanMeetingKindDeclared(
  { name, contact }: IAutoMovieMotionHumanMeeting.IKindRole,
  side: AutoMovieHumanSide,
): IHumanMeetingKindDeclared {
  if (contact.type === "site")
    return {
      name,
      site: true,
      pivot: (role: IAutoMovieMotionMeetingRole): IHumanMeetingKindPivot => {
        const hips: IAutoMovieVector3 =
          role.bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
        return {
          point: hips,
          radius: AutoMovieEngineVector3.distance(hips, humanMeetingKindSite(role, contact)),
        };
      },
      band: (): null => null,
      rest: (role: IAutoMovieMotionMeetingRole): IAutoMovieVector3 =>
        humanMeetingKindSite(role, contact),
      facing: (forward: IAutoMovieVector3): IAutoMovieVector3 => forward,
    };
  const right: boolean = side === "right";
  const shoulder: number = right
    ? AutoMovieEngineBoneIndex.rightUpperArm
    : AutoMovieEngineBoneIndex.leftUpperArm;
  const hand: number = right
    ? AutoMovieEngineBoneIndex.rightHand
    : AutoMovieEngineBoneIndex.leftHand;
  return {
    name,
    site: false,
    pivot: ({ body, bones }: IAutoMovieMotionMeetingRole): IHumanMeetingKindPivot => ({
      point: bones[shoulder]!.worldPosition,
      radius:
        body.measure.upperArm + body.measure.forearm + body.measure.hand / 2,
    }),
    band: ({ body, posture }: IAutoMovieMotionMeetingRole): number =>
      posture.root.y +
      prepareHumanTargetGridHeight(body)(contact.height) *
        body.measure.stature,
    rest: ({ bones }: IAutoMovieMotionMeetingRole): IAutoMovieVector3 =>
      bones[hand]!.worldPosition,
    facing: prepareHumanMeetingKindFacing(contact.facing, right),
  };
}
