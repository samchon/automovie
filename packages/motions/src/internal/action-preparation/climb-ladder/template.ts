import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanClimbLadder,
  IAutoMovieMotionHumanLadder,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanHand } from "../../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HumanLadder } from "../../climbing/HumanLadder";
import { prepareLadderCourse } from "../../climbing/prepareLadderCourse";
import { planLadderAccess } from "../../support-contacts/planLadderAccess";
import { planHumanAction } from "../planHumanAction";
import { prepareHumanPart } from "../prepareHumanPart";
import { prepareHumanPlan } from "../prepareHumanPlan";

/*
 * Climbing a vertical fixed ladder from the floor before it in the four-beat
 * lateral pattern: right hand, right foot, left hand, left foot, one limb
 * moving at a time, so three limbs always hold the ladder (Jensen and Holland
 * 2020, Int J Environ Res Public Health 17:2897; three points of control,
 * OSHA 1926.1053(b)(22)).
 *
 * The ladder is a fixture prop whose rungs are its affordances `rung1`
 * upward (`HumanLadder`), spaced inside OSHA 1910.23(b)(2)'s 25 to 36 cm, and
 * the climber stands before it (`admitLadderClimb`). Both hands first reach
 * their rung, each in its shoulder's plane, while the feet stay on the floor
 * (`handsOn`). Then each
 * beat moves one limb up one rung: a hand grips the rung's middle line overhand,
 * its digits closing on the rung as it holds and opening as it lets go, a foot
 * stands with its ball on the rung's crown. The body is the hang base's: each
 * stance is the multi-contact posture nearest the one before, braced square to
 * the rigid ladder so the pelvis stays centred between the rails, and the new
 * hold bears before the old one lets go (`AutoMovieMotionHumanBase.hang`).
 *
 * A beat lasts a quarter of a rung at the climber's cadence, read at their
 * skill between the slowest and the fastest measured on short fixed ladders
 * (17 and 34.5 rungs a minute, Barron et al. 2017), and the performer's
 * manner varies it further by seed. Events: `handsOn`, then per
 * beat `<limb>Release<n>` as the limb leaves and `<limb>Contact<n>` as it
 * holds again.
 *
 * A named `landing` hands the whole floor-to-landing route, up or down, to
 * `planLadderAccess`, which stages it over the shared support law.
 */

/**
 * Plan a ladder climb.
 *
 * @param context The action's context.
 * @returns The plan, with the ladder it climbs.
 * @throws When the ladder is no fixture, leans, spaces its rungs outside the
 *   OSHA band or has too few above the hands, when the climber does not
 *   stand before it facing it, or when the rung count is not a positive
 *   integer.
 */
export function template(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClimbLadder.IParams>,
): IAutoMovieMotionHumanClimbLadder.IPrepared {
  const count: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "rungs",
    context.params.rungs ?? 3,
  );
  const ladder: IAutoMovieMotionHumanLadder.ILadder = HumanLadder(
    context,
    context.params.ladder,
  );
  if (context.params.landing !== undefined) {
    const access: IAutoMovieMotionHumanActionPlan = planLadderAccess(
      context,
      ladder,
      context.params.landing,
    );
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "climb", length: access.end, fixed: true, event: false },
      ],
    });
    return {
      ...AutoMovieMotionHumanAuthoring.prepare(context, {
        phases: { ...phases, events: () => [] },
        base: prepareHumanPlan(planHumanAction(access, context)),
        parts: [],
        family: "climbLadder",
      }),
      ladder,
    };
  }
  const { phases, stances, defaults, closes } = prepareLadderCourse(
    context,
    context.params.ladder,
    ladder,
    count,
    "rungs",
    context.params.manner,
  );

  return {
    ...AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.hang(context, {
        phases,
        stances,
        braced: true,
      }),
      family: "climbLadder",
      parts: [
        prepareHumanPart({ defaults }),
        // Each hand closes on its hold as it grasps and opens as it lets go.
        ...closes.map((close) =>
          AutoMovieMotionHumanHand.close(context, {
            phases,
            side: close.side,
            target: {
              type: "site",
              entity: context.params.ladder,
              site: close.site,
            },
            start: close.start,
            ...(close.end === undefined ? {} : { end: close.end }),
          }),
        ),
      ],
    }),
    ladder,
  };
}
