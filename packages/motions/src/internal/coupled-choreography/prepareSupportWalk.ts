import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionJointTiming,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { IDENTITY } from "../reference-frames/IDENTITY";
import type { HumanCoupledSupportWalkRole } from "./HumanCoupledSupportWalkRole";
import type { IPreparedSupportWalk } from "./IPreparedSupportWalk";
import { SUPPORT_WALK_DURATION } from "./SUPPORT_WALK_DURATION";
import { SUPPORT_WALK_SPEED } from "./SUPPORT_WALK_SPEED";
import type { SupportWalkInstant } from "./SupportWalkInstant";

/**
 * One role's clock and walk in a supported walk. The arms are drawn and taken
 * over `drape`, which every role agrees as the longest any of them needs
 * (`IAutoMovieMotionHumanActionContext.timing`; its own need alone outside a
 * performance). From `walk` the role walks straight ahead along its entry
 * heading, the arms not swinging, at the speed all three share
 * (`SUPPORT_WALK_SPEED`), as far as that speed goes in `duration` seconds; the
 * walk ends the act.
 *
 * @param context The role's context; its entry stands on the floor.
 * @param role The role.
 * @param partners The other two roles.
 * @param need The seconds this role's arms need to reach their holds.
 * @returns The phases and walk, or the admission findings with the locally
 *   prepared walk when one exists.
 */
export function prepareSupportWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportWalk>,
  role: HumanCoupledSupportWalkRole,
  partners: readonly IAutoMovieMotionHumanActionContext.IPartner[],
  need: number,
): IAutoMovieResult<IPreparedSupportWalk, IAutoMovieMotionError, IPreparedSupportWalk | null> {
  const duration = admitHumanNumericRange(
    "duration",
    context.params.duration ?? SUPPORT_WALK_DURATION,
    { kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "s" },
  );
  if (!duration.success) return duration;
  // Straight ahead of the entry root, on the floor the left sole stands on.
  const ahead: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(
    context,
    {
      target: {
        type: "offset",
        of: { type: "root" },
        transform: {
          position: { x: 0, y: 0, z: SUPPORT_WALK_SPEED * duration.value },
          rotation: IDENTITY,
        },
      },
    },
  )(0).position;
  const floor: number = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", site: "soleLeft" },
  })(0).position.y;
  const route: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    mode: "walk",
    path: [{ x: ahead.x, y: floor, z: ahead.z }],
    speed: SUPPORT_WALK_SPEED,
    armSwing: 0,
  };
  const locomotion = AutoMovieMotionHumanStep.prepareLocomote(context, route);
  if (!locomotion.success && locomotion.value === null) return { ...locomotion, value: null };
  const planned = locomotion.value!;
  const agreed: IAutoMovieMotionJointTiming | undefined = locomotion.success ? context.timing?.(
    "supportWalk",
    role,
    partners,
    [{ name: "drape", least: need }],
  ) : undefined;
  const drape: number =
    agreed === undefined ? need : agreed.phases[0]!.end - context.offset;
  const phases: IAutoMovieMotionHumanPhases<SupportWalkInstant> =
    AutoMovieMotionHumanPhases.sequence<SupportWalkInstant>(context, {
      phases: [
        { name: "drape", length: drape, fixed: true },
        { name: "walk", length: planned.end, fixed: true },
      ],
    });
  const walk = planned.place<SupportWalkInstant>({
    phases,
    start: "walk",
    end: "end",
  });
  const warnings = [...(locomotion.warnings ?? []), ...(walk.warnings ?? [])];
  const notes = warnings.length === 0 ? {} : { warnings };
  if (locomotion.success && walk.success)
    return { success: true, value: { phases, walk: walk.value }, ...notes };
  return {
    success: false,
    value: walk.value === null ? null : { phases, walk: walk.value },
    errors: [
      ...(locomotion.success ? [] : locomotion.errors),
      ...(walk.success ? [] : walk.errors),
    ],
    ...notes,
  };
}
