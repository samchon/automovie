import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanPhases, IAutoMovieMotionHumanExerciseKey, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import type { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";
import type { LeanOnInstant } from "./LeanOnInstant";
import { leanOnSole } from "./leanOnSole";

/**
 * Leans on a wall, counter or rail before returning to the entry stance.
 */
export function everydayLeanOn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanEveryday.ILeanOn>,
): IAutoMovieMotionHumanPrepared {
  const { effector, target, angle, approach, hold, recovery }: AutoMovieMotionHumanEveryday.ILeanOn =
    context.params;
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  if (effector.type === "forearm")
    AutoMovieMotionHumanEntry.free(context, {
      side: effector.side,
      axis: "effector.side",
    });
  AutoMovieMotionHumanRefusal.Bound.above("angle", angle, 0, "degrees");
  const phases: IAutoMovieMotionHumanPhases<LeanOnInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "approach",
            approach,
            0,
            "s",
          ),
          fixed: true,
          event: false,
        },
        {
          name: "contact",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "hold",
            hold,
            0,
            "s",
          ),
          fixed: true,
          still: true,
        },
        {
          name: "release",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "recovery",
            recovery,
            0,
            "s",
          ),
          fixed: true,
        },
      ],
    });
  const stood: IAutoMovieMotionHumanExerciseKey.IKey =
    AutoMovieMotionHumanTrunk.pitchKey(context);
  const leaned: IAutoMovieMotionHumanExerciseKey.IKey =
    AutoMovieMotionHumanTrunk.pitchKey(context, {
      direction: effector.type === "back" ? "backward" : "forward",
      degrees: angle,
    });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.support(context, {
      phases,
      contacts: [
        leanOnSole(context, "left"),
        leanOnSole(context, "right"),
        { effector, target, start: "contact", end: "release" },
      ],
      keys: [
        { time: "start", posture: stood, stop: true },
        { time: "contact", posture: leaned, stop: true },
        { time: "release", posture: leaned, stop: true },
        { time: "end", posture: stood, stop: true },
      ],
      balance: "static",
      ends: "standing",
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
    decisive: "contact",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        {
          target: "stand",
          window: { start: 1, end: 1 },
          keep: ["stanceFoot"],
          blend: "deliberate",
        },
      ],
    }),
  });
}
