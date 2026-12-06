import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import type { AutoMovieMotionHumanExpression } from "../../everyday/AutoMovieMotionHumanExpression";
import { CLUTCH_REACH } from "./CLUTCH_REACH";
import { CLUTCH_RETURN } from "./CLUTCH_RETURN";
import { RELEASE_CUTS } from "./RELEASE_CUTS";
import type { PainInstant } from "./pain-clutch/PainInstant";
import { LOWER_BACK_TURN } from "./pain-clutch/LOWER_BACK_TURN";
import type { IPain } from "./pain-clutch/IPain";
import { PAIN } from "./pain-clutch/PAIN";

/**
 * Guard a sore area and clutch it with one free hand.
 *
 * The palm goes to the temple, sternum or side of the neck. A reach behind
 * the body lays the back of the hand on the lower back with its fingers
 * pointing across the waist. The temple and neck use the selected hand's
 * side. The hand makes contact at `grip` after 0.625 s, follows the site's
 * bone, and returns to its entry posture within 0.5 s after `release`.
 * A cut to `stand` or `gesture` opens at `release`.
 *
 * Keefe et al. (1984) observed guarding and touching in low-back pain.
 * The guards, timing and other sites are provisional staging choices.
 *
 * @param context The occurrence with its site, hand and optional dwell.
 * @returns The guard and self-grip with `grip` as its decisive event.
 * @throws {AutoMovieMotionHumanRefusal} `affordance` on `hand` when it holds
 *   an object or bears on a support. Free the hand or choose the other.
 *   `parameter` on `phases[1].length` for a negative `hold`. The grip may
 *   also refuse an unreachable site or an inadmissible approach.
 * @see https://pubmed.ncbi.nlm.nih.gov/6238269/
 * @see https://pubmed.ncbi.nlm.nih.gov/40359619/
 */
export function planHumanPainClutch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpression.IPainClutch>,
): IAutoMovieMotionHumanPrepared {
  const { site, hand = "right", hold = 0.75 }: AutoMovieMotionHumanExpression.IPainClutch = context.params;
  const side: AutoMovieHumanSide = AutoMovieMotionHumanEntry.free(context, {
    side: hand,
    axis: "hand",
  });
  const row: IPain = PAIN[site];
  const phases: IAutoMovieMotionHumanPhases<PainInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: CLUTCH_REACH, fixed: true, event: false },
        { name: "clutch", length: hold, fixed: true, event: false },
        { name: "unwind", length: CLUTCH_RETURN, fixed: true, event: false },
      ],
    });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const guard: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanPose.add(
    context,
    {
      phases,
      start: "start",
      end: "end",
      rise: CLUTCH_REACH,
      fall: CLUTCH_RETURN,
      angles: row.angles,
    },
  );
  const guarded: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base, guard]);
  const contact: IAutoMovieMotionHumanPreparedPart =
    site === "back"
      ? AutoMovieMotionHumanGrip.handBack(guarded, {
          phases,
          side,
          site: "lowerBack",
          contact: "clutch",
          release: "unwind",
          back: "end",
          elbow: { type: "preset", preset: "behind" },
          turn: LOWER_BACK_TURN[side],
        })
      : AutoMovieMotionHumanGrip.on(guarded, {
          phases,
          side,
          target: { type: "site", site: row.regions[side] },
          time: "clutch",
          release: "unwind",
          back: "end",
        });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    family: "painClutch",
    decisive: "grip",
    interrupts: RELEASE_CUTS,
    parts: [guard, contact],
  });
}
