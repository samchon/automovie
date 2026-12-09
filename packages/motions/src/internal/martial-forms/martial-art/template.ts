import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../authoring/AutoMovieMotionHumanReach";
import { planHumanAction } from "../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { SIDES } from "../../reference-frames/SIDES";
import type { IMartialArtArmKey } from "../IMartialArtArmKey";
import type { IMartialArtArms } from "../IMartialArtArms";
import type { IMartialArtPlan } from "../IMartialArtPlan";
import { interrupts as martialArtInterrupts } from "./interrupts";
import { plan as martialArtPlan } from "./plan";

/*
 * Martial-art forms other than kickboxing: the karate horse stance
 * (kiba-dachi), alternating straight punches from it (choku-zuki) and the tai
 * chi push in a bow stance.
 *
 * - Horse stance: the left foot steps out until the feet stand two shoulder
 *   widths apart (provisional) and the hips sink a fifth of the thigh
 *   (provisional), held, and the foot steps back.
 * - Choku-zuki: each fist leaves a waist-high chamber outside the live
 *   shoulder, palm up, and reaches the midline at chest height palm down, the
 *   elbow tucked to the flank; the other fist returns to its chamber
 *   (hikite). Each punch extends in 0.2 s and stays 0.2 s, inside the 400 ms
 *   a choku-zuki takes (VencesBrito et al. 2011); the hands alternate.
 * - Tai chi push: the lead foot steps ahead a provisional 0.35 statures over
 *   3.3 s as the hips come half the step forward and sink until both legs
 *   reach their feet. Over 3 s more the weight shifts to six tenths of the step
 *   as the palms push to an arm's reach ahead. The weight shifts back over 3 s,
 *   and the foot returns over 3.3 s. These timings stage the slow, continuous
 *   form of tai chi (Wu and Hitt 2005).
 *
 * The karate and tai chi stance phrases link their own support transfers and
 * arm carriage on a single clock. The taekwondo and Muay Thai solo resets share
 * that support and recovery clock under their styles' low and high guards.
 * Their distinct pelvis paths and guard sites are authored blocking for screen
 * animation.
 *
 * Each arm is one keyed reach (`AutoMovieMotionHumanReach.arm`) over the
 * stance: it leaves the hanging rest at the start, reaches each of the form's
 * places as the plan times it, every key fitted once on the stance beneath
 * and joined by minimum-jerk quintics (Flash and Hogan 1985), and is back at
 * rest by the end.
 */

/**
 * Plan a martial-art technique.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the count is not a positive whole number or the
 * hold is negative.
 */
export function template(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMartialArt.IParams>,
): IAutoMovieMotionHumanPrepared {
  const planned: IMartialArtPlan = martialArtPlan(context);
  const end: number = planned.plan.end;
  const arms: IMartialArtArms | undefined = planned.arms;
  // The form's key seconds as instants: each phase opens at one.
  const times: number[] =
    arms === undefined
      ? []
      : [
          ...new Set(
            SIDES.flatMap((side: AutoMovieHumanSide): number[] =>
              arms.keys[side].flatMap((key: IMartialArtArmKey): number[] =>
                key.end === undefined ? [key.start] : [key.start, key.end],
              ),
            ),
          ),
        ].sort((a: number, b: number): number => a - b);
  const instant = (time: number): `key${number}` => `key${times.indexOf(time)}`;
  const phases: IAutoMovieMotionHumanPhases<
    "form" | `key${number}` | "start" | "end"
  > = AutoMovieMotionHumanPhases.sequence<"form" | `key${number}`>(context, {
    phases: [
      { name: "form", length: times[0] ?? end, fixed: true, event: false },
      ...times.map((time: number, i: number) => ({
        name: `key${i}` as const,
        length: (times[i + 1] ?? end) - time,
        fixed: true,
        event: false,
      })),
    ],
  });
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPlan(
    planHumanAction(planned.plan, context),
  );
  const stance: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base]);
  const parts: IAutoMovieMotionHumanPreparedPart[] =
    arms === undefined
      ? []
      : SIDES.map(
          (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedPart =>
            AutoMovieMotionHumanReach.arm(stance, {
              phases,
              side,
              stages: arms.keys[side].map((key: IMartialArtArmKey) => ({
                type: "goal" as const,
                goal: {
                  effector: { type: "hand" as const, side },
                  target: { type: "world" as const, transform: key.transform },
                  align: "frame" as const,
                  track: "frozen" as const,
                  // A punch extends the arm past the elbow flexion of daily
                  // reaches (`reach.margin`) to the arm's length.
                  ...(key.extended
                    ? { margin: { type: "share" as const, share: 1 } }
                    : {}),
                },
                start: instant(key.start),
                // A place held for no time is left as it is reached.
                ...(key.end === undefined || key.end === key.start
                  ? {}
                  : { end: instant(key.end) }),
              })),
              back: "end",
              shape: arms.shape,
              elbow: { type: "preset", preset: arms.elbow },
              // The form holds its stance: no arm recruits a lean or a step.
              recourse: [],
            }),
        );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base,
    parts,
    interrupts: martialArtInterrupts,
    family: "martialArt",
  });
}
