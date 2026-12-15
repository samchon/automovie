import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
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
  interface IDrape {
    goal: IAutoMovieMotionHumanEffectorGoal;
    travel: number;
  }
  function drawn(
    side: AutoMovieHumanSide,
    subject: string,
  ): IAutoMovieResult<IDrape, IAutoMovieMotionError, null> {
    // Drape across the helper's far neck when in reach; when a shorter helped
    // person cannot reach past a taller helper's far neck, fall back to the
    // near neck or upper chest so both builds hold the wrist in front of the
    // helper without crossing behind the torso.
    const sites: readonly AutoMovieHumanoidRegion[] =
      side === "left"
        ? ["neckLeft", "neckRight", "sternum", "chestRight"]
        : ["neckRight", "neckLeft", "sternum", "chestLeft"];
    const effector: IAutoMovieMotionHumanEffectorHand = {
      type: "hand",
      side,
      surface: "wrist",
    };
    let fallback: IAutoMovieResult<IDrape, IAutoMovieMotionError, null> | undefined;
    for (const site of sites) {
      const relative: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareRelative>> =
        AutoMovieMotionHumanFrame.prepareRelative(context, {
          target: { type: "site", entity: subject, site },
          in: { type: "root" },
        })(0);
      if (!relative.success) return relative;
      const goal: IAutoMovieMotionHumanEffectorGoal = {
        effector,
        target: {
          type: "offset",
          of: { type: "root" },
          transform: relative.value,
        },
        align: "contact",
        track: "live",
      };
      const measured: ReturnType<ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasure>> =
        AutoMovieMotionHumanReach.prepareMeasure(context, {
          limb: side === "left" ? "leftArm" : "rightArm",
          side,
          target: goal.target,
          effector,
        })(0);
      if (!measured.success) return withContactWarnings(measured, relative);
      const result: IAutoMovieResult<IDrape, IAutoMovieMotionError, null> = withContactWarnings(
        { ...measured, value: { goal, travel: measured.value.travel } },
        relative,
      );
      if (measured.value.slack >= 0) return result;
      fallback ??= result;
    }
    return fallback!;
  }
  const left: ReturnType<typeof drawn> = drawn("left", helper);
  if (!left.success) return left;
  const right: ReturnType<typeof drawn> = drawn("right", second);
  if (!right.success) return withContactWarnings(right, left);
  const transport: ReturnType<typeof AutoMovieMotionHumanVariation.transport> = AutoMovieMotionHumanVariation.transport(
    context,
    {
      distance: Math.max(left.value.travel, right.value.travel),
      target: 0,
    },
  );
  if (!transport.success) return withContactWarnings(transport, left, right);
  const support: ReturnType<typeof prepareSupportWalk> = prepareSupportWalk(
    context,
    "helped",
    [
      { role: "helper", subject: helper },
      { role: "second", subject: second },
    ],
    transport.value.duration,
  );
  if (!support.success && support.value === null) return withContactWarnings({ ...support, value: null }, left, right, transport);
  const { phases, walk }: NonNullable<typeof support.value> = support.value!;
  if (!support.success)
    return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base: { ...support, value: walk },
        parts: [],
      }), left, right, transport);
  function arm(
    side: AutoMovieHumanSide,
    goal: IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieMotionHumanReach.IArm<SupportWalkInstant> {
    return {
      phases,
      side,
      stages: [{ type: "goal", goal, start: "walk", end: "end" }],
      beneath: walk,
      recourse: [],
    };
  }
  const composed: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(
    context,
    {
      phases,
      base: walk,
      parts: [
        AutoMovieMotionHumanReach.both(context, {
          left: arm("left", left.value.goal),
          right: arm("right", right.value.goal),
        }),
      ],
      interrupts: {},
    },
  );
  return withContactWarnings(composed, left, right, transport, support);
}
