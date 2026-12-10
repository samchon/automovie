import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionJointTiming,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { IDENTITY } from "../reference-frames/IDENTITY";
import type { HumanCoupledSupportWalkRole } from "./HumanCoupledSupportWalkRole";
import { SUPPORT_WALK_DURATION } from "./SUPPORT_WALK_DURATION";
import { SUPPORT_WALK_SPEED } from "./SUPPORT_WALK_SPEED";
import type { SupportWalkInstant } from "./SupportWalkInstant";

/** One role's clock and walk in a supported walk. */
export interface IPreparedSupportWalk {
  /** The act's phases: the arms drawn and taken, then the walk. */
  phases: IAutoMovieMotionHumanPhases<SupportWalkInstant>;

  /** The walk, the act's base. */
  walk: IAutoMovieMotionHumanPreparedPart;
}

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
 * @returns The phases and the walk.
 * @throws {AutoMovieMotionHumanRefusal} `parameter` on `duration` for no
 *   positive seconds, and as `AutoMovieMotionHumanStep.prepareLocomote` refuses
 *   the walk.
 */
export function prepareSupportWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportWalk>,
  role: HumanCoupledSupportWalkRole,
  partners: readonly IAutoMovieMotionHumanActionContext.IPartner[],
  need: number,
): IPreparedSupportWalk {
  const duration: number = AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    context.params.duration ?? SUPPORT_WALK_DURATION,
    0,
    "s",
  );
  // Straight ahead of the entry root, on the floor the left sole stands on.
  const ahead: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(
    context,
    {
      target: {
        type: "offset",
        of: { type: "root" },
        transform: {
          position: { x: 0, y: 0, z: SUPPORT_WALK_SPEED * duration },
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
  const locomotion: IAutoMovieMotionHumanStep.IPreparedLocomotion =
    AutoMovieMotionHumanStep.prepareLocomote(context, route);
  const agreed: IAutoMovieMotionJointTiming | undefined = context.timing?.(
    "supportWalk",
    role,
    partners,
    [{ name: "drape", least: need }],
  );
  const drape: number =
    agreed === undefined ? need : agreed.phases[0]!.to - context.offset;
  const phases: IAutoMovieMotionHumanPhases<SupportWalkInstant> =
    AutoMovieMotionHumanPhases.sequence<SupportWalkInstant>(context, {
      phases: [
        { name: "drape", length: drape, fixed: true },
        { name: "walk", length: locomotion.end, fixed: true },
      ],
    });
  return {
    phases,
    walk: locomotion.place<SupportWalkInstant>({
      phases,
      start: "walk",
      end: "end",
    }),
  };
}
