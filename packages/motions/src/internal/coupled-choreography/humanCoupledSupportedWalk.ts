import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import type { SupportWalkInstant } from "./SupportWalkInstant";
import { prepareSupportWalk } from "./prepareSupportWalk";

/**
 * `AutoMovieMotionHumanSocial.supportedWalk`.
 *
 * @param context The helped person's context and the two helpers.
 * @returns The prepared drape and walk.
 */
export function humanCoupledSupportedWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportedWalk>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { helper, second } = context.params;
  const drawn = (
    side: AutoMovieHumanSide,
    subject: string,
  ): { goal: IAutoMovieMotionHumanEffectorGoal; travel: number } => {
    const effector: IAutoMovieMotionHumanEffectorHand = {
      type: "hand",
      side,
      surface: "wrist",
    };
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector,
      target: {
        type: "offset",
        of: { type: "root" },
        transform: AutoMovieMotionHumanFrame.prepareRelative(context, {
          target: {
            type: "site",
            entity: subject,
            site: side === "left" ? "neckLeft" : "neckRight",
          },
          in: { type: "root" },
        })(0),
      },
      align: "contact",
      track: "live",
    };
    return {
      goal,
      travel: AutoMovieMotionHumanReach.prepareMeasure(context, {
        limb: side === "left" ? "leftArm" : "rightArm",
        side,
        target: goal.target,
        effector,
      })(0).travel,
    };
  };
  const left = drawn("left", helper);
  const right = drawn("right", second);
  const transport: ReturnType<typeof AutoMovieMotionHumanVariation.transport> = AutoMovieMotionHumanVariation.transport(context, {
    distance: Math.max(left.travel, right.travel),
    target: 0,
  });
  if (!transport.success) return transport;
  const support: ReturnType<typeof prepareSupportWalk> = prepareSupportWalk(
    context,
    "helped",
    [
      { role: "helper", subject: helper },
      { role: "second", subject: second },
    ],
    transport.value.duration,
  );
  if (!support.success && support.value === null) return { ...support, value: null };
  const { phases, walk }: NonNullable<typeof support.value> = support.value!;
  if (!support.success) return {
    ...support,
    value: AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { ...phases, events: () => [] }, base: walk, parts: [], interrupts: {},
    }),
  };
  const arm = (
    side: AutoMovieHumanSide,
    goal: IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieMotionHumanReach.IArm<SupportWalkInstant> => ({
    phases,
    side,
    stages: [{ type: "goal", goal, start: "walk", end: "end" }],
    beneath: walk,
    recourse: [],
  });
  const composed: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: walk,
    parts: [
      AutoMovieMotionHumanReach.both(context, {
        left: arm("left", left.goal),
        right: arm("right", right.goal),
      }),
    ],
    interrupts: {},
  });
  return support.warnings === undefined
    ? composed
    : { ...composed, warnings: [...support.warnings, ...(composed.warnings ?? [])] };
}
