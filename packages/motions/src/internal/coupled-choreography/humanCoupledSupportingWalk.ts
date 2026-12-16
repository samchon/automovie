import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanMeeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { prepareHumanBaseOnly } from "../part-composition/prepareHumanBaseOnly";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { compileHumanCoupledSupportingWalk } from "./compileHumanCoupledSupportingWalk";
import { prepareSupportWalk } from "./prepareSupportWalk";

/**
 * `AutoMovieMotionHumanSocial.supportingWalk`.
 *
 * @param context The helper's context, the helped person and the other helper.
 * @returns The prepared holds and walk.
 */
export function humanCoupledSupportingWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportingWalk>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { of: helped, beside, side } = context.params;
  const near: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const support: ReturnType<typeof prepareSupportWalk> = prepareSupportWalk(
    context,
    side === "left" ? "helper" : "second",
    [
      { role: "helped", subject: helped },
      { role: side === "left" ? "second" : "helper", subject: beside },
    ],
    0,
  );
  if (!support.success && support.value === null) return { ...support, value: null };
  const { phases, walk }: NonNullable<typeof support.value> = support.value!;
  if (!support.success)
    return prepareHumanBaseOnly(context, {
      clocks: [phases],
      parts: [{ ...support, value: walk }],
    });
  const far: IAutoMovieMotionHumanMeeting.ILinkHold = {
    effector: { type: "hand", side, surface: "grip" },
    on: { type: "site", site: side === "left" ? "wristLeft" : "wristRight" },
    kind: "grip",
  };
  // The near arm about the waist: its palm on the helped person's back on this
  // helper's own side, so the two helpers' arms meet behind it uncrossed.
  const close: IAutoMovieMotionHumanMeeting.ILinkHold = {
    effector: { type: "hand", side: near },
    on: { type: "site", site: side === "left" ? "kidneyLeft" : "kidneyRight" },
    kind: "bear",
  };
  // Only the arrival belongs to the approach. The link takes over at
  // that instant and follows both material sites on the shared gait keys.
  const drape: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"drape">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name: "drape", length: phases.time("walk"), fixed: true, event: false }],
    });
  if (!drape.success) return withContactWarnings(drape, support);
  type Approach = IAutoMovieMotionHumanReach.IArm<"start" | "drape" | "end">;
  const approach = (
    hand: AutoMovieHumanSide,
    hold: IAutoMovieMotionHumanMeeting.ILinkHold,
  ): Approach => ({
    phases: drape.value,
    side: hand,
    stages: [
      {
        type: "goal",
        goal: {
          effector: hold.effector,
          target: { ...hold.on, entity: helped },
          track: "frozen",
        },
        start: "end",
        touch: true,
      },
    ],
    beneath: walk,
    recourse: [],
  });
  const arms: Readonly<Record<AutoMovieHumanSide, Approach>> =
    side === "left"
      ? { left: approach(side, far), right: approach(near, close) }
      : { left: approach(near, close), right: approach(side, far) };
  const reached: ReturnType<typeof AutoMovieMotionHumanReach.both> = AutoMovieMotionHumanReach.both(
    context,
    arms,
  );
  const linked: ReturnType<typeof AutoMovieMotionHumanMeeting.link> | undefined = reached.success
    ? AutoMovieMotionHumanMeeting.link(
        // The material frame starts from the actual arrival wrist and elbow.
        AutoMovieMotionHumanAuthoring.over(context, [walk, reached.value]),
        {
          phases,
          partner: helped,
          holds: [far, close],
          role: "lead",
          start: "walk",
        },
      )
    : undefined;
  const composed: ReturnType<typeof compileHumanCoupledSupportingWalk> = compileHumanCoupledSupportingWalk(context, {
    clocks: [phases],
    parts: [walk],
    tails: [linked === undefined ? [reached] : [reached, linked]],
  });
  return withContactWarnings(composed, support, drape);
}
