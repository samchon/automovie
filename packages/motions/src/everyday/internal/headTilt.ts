import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanHeadTilt,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { HumanBound } from "../../law/internal/HumanBound";

/*
 * Tilt toward one shoulder, hold, then return over the entry posture or a
 * carrier that yields its head. Hadar, Steiner and Clifford Rose (1985, J
 * Nonverbal Behav 9:214) observed single-direction head movements during
 * conversational listening. The 20 degree cap and the default 0.9 second
 * phrase divided into thirds are provisional, missing: the amplitude and
 * duration of a listener's lateral head tilt. The 0.6 second minimum leaves 0.2
 * seconds for the carrier's fade at each end.
 * @see https://doi.org/10.1007/BF00986881
 */
export const headTilt: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanHeadTilt> =
  AutoMovieMotionHumanAuthoring.law({
    name: "headTilt",
    overlay: true,
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "any", window: "anytime", blend: "smooth" }],
    }),
    accepts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "any", window: "anytime", blend: "smooth" }],
    }),
    plan: act,
  });

/*
 * One lateral roll with its peak at `stroke`, held, and returned from `relax`:
 * the phrase in thirds, 0.9 seconds when unstated and at least 0.6, with the
 * phrase's instants as events (`ready` and `strokeStart` at the start,
 * `stroke`, `strokeEnd` and `relax` at two thirds).
 * Parameter context: The authored roll, duration and posture underneath.
 * Returns: The head-only act over the base.
 * If `degrees` is outside [-20, 20] or the duration is below 0.6 seconds.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeadTilt>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const degrees: number = HumanBound.within(
    "degrees",
    context.params.degrees,
    -20,
    20,
    "degrees",
  );
  const third: number =
    HumanBound.least("seconds", context.params.duration ?? 0.9, 0.6, "s") / 3;
  const phases: IAutoMovieMotionHumanPhases<TiltInstant | "ready" | "relax"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "strokeStart", length: third, fixed: true },
        { name: "stroke", length: third, still: true },
        { name: "strokeEnd", length: third, fixed: true },
      ],
      names: { start: "ready", strokeEnd: "relax" },
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanLook.tilt(context, {
        phases,
        from: "start",
        to: "end",
        rise: third,
        fall: third,
        // `degrees` tilts toward the right shoulder; `roll` toward the left.
        roll: -degrees,
      }),
    ],
  };
}

/*
 * The tilt's phase instants.
 */
type TiltInstant = "start" | "strokeStart" | "stroke" | "strokeEnd" | "end";
