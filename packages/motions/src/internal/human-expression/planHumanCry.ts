import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRepeat } from "../../authoring/AutoMovieMotionHumanRepeat";
import { admitHumanEntryFreeHand } from "../action-entry/requireHumanEntryFreeHand";
import { CLUTCH_REACH } from "./CLUTCH_REACH";
import { CLUTCH_RETURN } from "./CLUTCH_RETURN";
import { RELEASE_CUTS } from "./RELEASE_CUTS";

/**
 * Cover the face with the right palm while the shoulders heave with sobs.
 *
 * The palm reaches the cheek at `cover` and follows it until `release`.
 * The eight chest and shoulder pulses take place during that hold. Gross,
 * Fredrickson and Levenson (1994) measured respiratory changes during
 * crying. The 4 s hold, pulse count and angles are staging choices.
 * A cut to `stand` or `gesture` opens at `release`.
 *
 * @param context The occurrence and its entry support.
 * @returns The covered sob with `cover` as its decisive event.
 * @throws {Error} `affordance` on `hand` when the
 *   right hand holds an object or bears on a support.
 * @see https://doi.org/10.1111/j.1469-8986.1994.tb01049.x
 */
export function planHumanCry(
  context: IAutoMovieMotionHumanActionContext,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const hand: ReturnType<typeof admitHumanEntryFreeHand> = admitHumanEntryFreeHand(context, {
    side: "right",
    axis: "hand",
  });
  if (!hand.success) return hand;
  const side: AutoMovieHumanSide = hand.value;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "prepare" | "cover" | "release" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "prepare", length: CLUTCH_REACH, fixed: true, event: false },
      { name: "cover", length: 4, fixed: true, event: false },
      { name: "release", length: CLUTCH_RETURN, fixed: true },
    ],
  });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const sobs = AutoMovieMotionHumanRepeat.of(
    context,
    {
      phases,
      start: "cover",
      end: "release",
      count: 8,
      envelope: "sine2",
      events: "sob",
      stroke: {
        type: "joint",
        angles: {
          chest: [-4, 0, 0],
          leftShoulder: [0, 6, 0],
          rightShoulder: [0, 6, 0],
        },
      },
    },
  );
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    family: "cry",
    decisive: "cover",
    interrupts: RELEASE_CUTS,
    parts: [
      sobs,
      ...(sobs.success ? [AutoMovieMotionHumanReach.face(
        AutoMovieMotionHumanAuthoring.over(context, [base, sobs.value]),
        {
          phases,
          side,
          region: "cheekRight",
          contact: "cover",
          start: "cover",
          end: "release",
        },
      )] : []),
    ],
  });
}
