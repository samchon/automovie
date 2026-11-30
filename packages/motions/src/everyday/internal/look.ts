import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";

/*
 * Standing and turning the eyes, head and trunk to a target, either at once or,
 * when cued by something seen or heard, after the performer's reaction time:
 * the orienting response of a bystander.
 *
 * The feet stay where they are (a stand, or the carried body under an
 * overlay), and the gaze is `AutoMovieMotionHumanLook.at`: the eyes' lines on
 * the target, recruited eyes, head and trunk in that order, each on its own
 * turn time, the target tracked while the action lasts. Use the gaze layer to
 * look while doing something else; this action is for a gaze that is the whole
 * performance or that must turn the trunk.
 *
 * An uncued look at a target outside the field the performer attends ahead
 * (`FIELD` either side of the heading) is refused: nothing there could have
 * drawn the look, so the author declares the cue. A cue delays the shift by a
 * simple reaction to the cue's sense (`AutoMovieMotionHumanVariation.reaction`:
 * `seen` by sight, `signal` by hearing), and the head and the trunk follow the
 * eyes toward a target the performer could not foresee (`Look.at`'s cue). The
 * turn phase lasts as long as the slowest part takes (`Look.measure`, with the
 * cue), and the look then holds the performer's draw of `HOLD` unless the
 * author states the duration.
 *
 * Events: `gazeOn`, when the eyes reach the target, and `settled`, when the
 * head and trunk end their turn (both `AutoMovieMotionHumanLook.at`'s).
 */
export const look: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLook.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "look",
    // A look holds no contact beyond the stand, so it can be cut anywhere.
    interrupts: {
      stand: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      walk: [
        {
          window: { start: 0, end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
      look: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    // Over a carrier a look claims the head, and the trunk when the shift
    // recruits it.
    overlay: true,
    plan: act,
  });

/*
 * Half the field a standing performer attends ahead, degrees: the binocular
 * field's half width, inside which a change draws a gaze without a cue
 * (Strasburger, Rentschler and Juttner 2011, J Vis 11(5):13, on the 120
 * degree binocular field).
 */
const FIELD: number = 60;

/*
 * How long a look holds after it settles when the author states no duration,
 * seconds: about two fixations of scene viewing, whose mean is near 0.3 s
 * (Henderson 2003, Trends Cogn Sci 7:498), scattered as fixation durations
 * are.
 */
const HOLD: IAutoMovieMotionHumanVariation.IRange = {
  key: "look.hold",
  novice: 0.6,
  elite: 0.6,
  unit: "s",
  axis: "timing",
  scatter: [0.3, 0.3],
  source: {
    type: "provisional",
    missing:
      "how long a bystander's orienting gaze dwells on what drew it, from eye tracking",
  },
};

/*
 * The look's act: a still wait for the cued reaction, the turn timed by the
 * shift's own measure (kept at that length, since the parts turn on their own
 * measure whatever the manner), then a still hold on the tracked target. A
 * duration shorter than the wait and the turn ends the turn where the duration
 * ends.
 * Parameter context: The authored target, recruit, cue and duration.
 * Returns: The act.
 * When an uncued target lies outside the attended field, or the duration is
 * not positive.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLook.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const cue: IAutoMovieMotionHumanLook.IParams["cue"] = context.params.cue;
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
      ...(cue === undefined ? {} : { cue }),
    });
  if (cue === undefined && Math.abs(shift.yaw) > FIELD)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "cue",
      value: null,
      feasible: { kind: "alternatives", values: ["seen", "signal"] },
      reason: `the target lies ${shift.yaw.toFixed(1)} degrees off the heading, outside the attended ${FIELD} degrees; declare the cue that draws the look`,
      fix: 'declare the cue that draws the look (cue: "seen" or "signal"), or turn toward the target first',
    });
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
  let delay: number = 0;
  if (cue !== undefined) {
    const reacted: IAutoMovieMotionHumanVariation.IReacted =
      AutoMovieMotionHumanVariation.reaction(context, {
        sense: cue === "signal" ? "heard" : "seen",
        stimulus: "look.cue",
      });
    delay = reacted.seconds;
    variations.push(...reacted.uses);
  }
  const settle: number = Math.max(shift.eyes, shift.head, shift.trunk);
  let duration: number;
  if (context.params.duration !== undefined) duration = context.params.duration;
  else {
    const held: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, { range: HOLD });
    duration = delay + settle + held.value;
    variations.push(held.use);
  }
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
  const at: IAutoMovieMotionHumanLook.IAt<LookInstant> = {
    phases,
    target,
    recruit,
    track: "live",
    from: "turn",
    to: "end",
    fall: 0,
  };
  // A cued shift leads with the eyes; an uncued, willed one starts every part
  // together.
  if (cue !== undefined) at.cue = cue;
  // A trunk turned on the look's own stand carries the hanging arms across
  // the thighs: they are let out as a swinging arm is.
  if (context.carrier === undefined) at.hanging = ["left", "right"];
  return {
    phases,
    base:
      context.carrier === undefined
        ? AutoMovieMotionHumanBase.stand(context, { phases })
        : AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanLook.at(context, at),
      AutoMovieMotionHumanAuthoring.part({ variations }),
    ],
  };
}

/*
 * The look's instants.
 */
type LookInstant = "start" | "react" | "turn" | "track" | "end";
