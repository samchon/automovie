import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSkill,
  IAutoMovieReactionTimeDistribution,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanInterrupt } from "../../compose/internal/AutoMovieMotionHumanInterrupt";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";
import { HumanSkill } from "../../skill/internal/HumanSkill";

/*
 * Standing and turning the eyes, head and trunk to a target, either at once or,
 * when cued by something seen or heard, after a seeded reaction time: the
 * orienting response of a bystander.
 *
 * The feet stay planted where they are (the stand law places the body), and the
 * gaze is `AutoMovieMotionHumanLook.at`: the eyes' lines on the target,
 * recruited eyes, head and trunk in that order, each on its own turn time, the
 * target tracked while the action lasts. Use the gaze layer to look while doing
 * something else; this action is for a gaze that is the whole performance or
 * that must turn the trunk.
 *
 * An uncued look at a target outside the 120 degree field the performer attends
 * ahead (60 degrees either side of the heading) is refused: nothing there could
 * have drawn the look, so the author declares the cue. A cue delays the shift
 * by a simple reaction time drawn from an ex-Gaussian, the distribution simple
 * reaction times follow (Hohle 1965, J Exp Psychol 69:382): a visual cue `seen`
 * with mu, sigma and tau of 260, 35 and 70 ms for a novice to 220, 25 and 40 ms
 * for an elite on the `reaction` axis, and an acoustic `signal` 40 ms faster in
 * mu, since simple auditory reaction is faster than visual by a few tens of
 * milliseconds (Welford 1980, Reaction Times). The values are provisional: they
 * place the mean inside the 200 to 300 ms of simple visual reaction in adults,
 * and no study located measures orienting onset by skill.
 *
 * Events: `gazeOn`, when the eyes reach the target, and `settled`, when the
 * head and trunk end their turn (both `AutoMovieMotionHumanLook.at`'s).
 */
export namespace look {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "look";

  /*
   * Cancel table: a look holds no contact beyond the stand, so it can be cut
   * anywhere.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    stand: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    walk: [
      {
        window: { start: 0, end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanInterrupt.BLENDS.deliberate,
      },
    ],
    look: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
  };

  /*
   * A look may be performed over a carrier: it claims the head, and the trunk
   * when the shift recruits it.
   */
  export const overlay: boolean = true;

  /*
   * Half the attended field ahead, degrees.
   */
  export const FIELD: number = 60;

  /*
   * Admit the starting yaw in degrees when the performer has no cue.
   */
  export function admitCue(
    yaw: number,
    cue: IAutoMovieMotionHumanLook.IParams["cue"],
  ): void {
    if (cue === undefined && Math.abs(yaw) > FIELD)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "cue",
        value: null,
        feasible: { kind: "alternatives", values: ["seen", "signal"] },
        reason: `the target lies ${yaw.toFixed(1)} degrees off the heading, outside the attended ${FIELD} degrees; declare the cue that draws the look`,
        fix: 'declare the cue that draws the look (cue: "seen" or "signal"), or turn toward the target first',
      });
  }

  /*
   * Plan a look: refuse an uncued target outside the attended field, draw a
   * cued look's reaction time, wait it out, then turn the gaze to the tracked
   * target and hold it there.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When an uncued target lies outside the attended field, or the duration is
   * not positive.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLook.IParams>,
  ): ReturnType<IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLook.IParams>["plan"]> {
    return AutoMovieMotionHumanAuthoring.act(context, act(context));
  }

  /*
   * The ex-Gaussian parameters of an orienting reaction, seconds: mu 0.26 s to
   * 0.22 s, sigma 35 ms to 25 ms and tau 70 ms to 40 ms on the `reaction` axis
   * (provisional), mu 40 ms lower for an acoustic cue (Welford 1980).
   * Parameter skill: The skill; its `reaction` axis scales the parameters.
   * Parameter cue: Visual or acoustic.
   * Returns: The parameters.
   */
  export function reactionLaw(
    skill: IAutoMovieMotionHumanSkill,
    cue: ReactionCue,
  ): IAutoMovieReactionTimeDistribution {
    return {
      mu:
        HumanSkill.quantity(skill, "reaction", 0.26, 0.22) -
        (cue === "signal" ? 0.04 : 0),
      sigma: HumanSkill.quantity(skill, "reaction", 0.035, 0.025),
      tau: HumanSkill.quantity(skill, "reaction", 0.07, 0.04),
    };
  }

  /*
   * The look's act: a still wait for the cued reaction, the turn timed by the
   * shift's own measure (kept at that length, since the parts turn on their
   * own measure whatever the manner), then a still hold on the tracked target.
   * A duration shorter than the wait and the turn ends the turn where the
   * duration ends.
   */
  function act(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLook.IParams>,
  ): IAutoMovieMotionHumanAuthoring.IAct {
    const recruit: IAutoMovieMotionHumanGaze.Recruit =
      context.params.recruit ?? "auto";
    const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(
      context,
      { target: context.params.target },
    );
    const shift: IAutoMovieMotionHumanLook.IMeasured =
      AutoMovieMotionHumanLook.measure(context, {
        target,
        recruit,
        seconds: 0,
      });
    admitCue(shift.yaw, context.params.cue);
    const delay: number =
      context.params.cue === undefined
        ? 0
        : Math.max(
            0.1,
            HumanSkill.reaction(
              reactionLaw(context.skill, context.params.cue),
              context.random("reaction"),
              0,
            ),
          );
    const settle: number = Math.max(shift.eyes, shift.head, shift.trunk);
    const duration: number = context.params.duration ?? delay + settle + 0.6;
    HumanBound.above("duration", duration, 0, "s");
    const react: number = Math.min(delay, duration);
    const turn: number = Math.min(settle, duration - react);
    const phases: IAutoMovieMotionHumanPhases<LookInstant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "react", length: react, still: true, event: false },
          { name: "turn", length: turn, fixed: true, event: false },
          {
            name: "track",
            length: duration - react - turn,
            still: true,
            event: false,
          },
        ],
      });
    return {
      phases,
      // The body under the look: the carrier's when the look is an overlay,
      // otherwise the stand law's.
      base:
        context.carrier === undefined
          ? AutoMovieMotionHumanBase.stand(context, { phases })
          : AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanLook.at(context, {
          phases,
          target,
          recruit,
          track: "live",
          // A cued shift leads with the eyes; an uncued, willed one starts
          // every part together.
          ...(context.params.cue === undefined ? {} : { cue: context.params.cue }),
          from: "turn",
          to: "end",
          fall: 0,
          // A trunk turned on the look's own stand carries the hanging arms
          // across the thighs: they are let out as a swinging arm is.
          ...(context.carrier === undefined
            ? { hanging: ["left", "right"] as const }
            : {}),
        }),
      ],
    };
  }
}

/*
 * The cues a look reacts to.
 */
type ReactionCue = "seen" | "signal";

/*
 * The look's instants.
 */
type LookInstant = "start" | "react" | "turn" | "track" | "end";
