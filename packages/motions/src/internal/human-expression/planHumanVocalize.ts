import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import type { AutoMovieMotionHumanExpression } from "../../everyday/AutoMovieMotionHumanExpression";
import { VOCAL_RECOVERY } from "./VOCAL_RECOVERY";
import { RECOVERY_CUTS } from "./RECOVERY_CUTS";

/**
 * Open the jaw and recruit the upper body for a scream or a shout.
 *
 * A scream opens wide over 0.125 s with the head lifted and shoulders
 * raised, then holds 0.875 s. A shout brings the head forward over 0.25 s
 * and holds 0.375 s. Schulman (1989) measured increased jaw movement in
 * loud speech. The timing and joint angles are provisional stage choices.
 * Sound can start at `voice`. A cut to `stand` or `gesture` opens at
 * `recover`, when the 0.375 s return begins.
 *
 * @param context The occurrence with its vocal kind and optional dwell.
 * @returns The visible vocal effort with `voice` as its decisive event.
 * @throws {AutoMovieMotionHumanRefusal} `parameter` on `phases[1].length`
 *   for a negative `hold`. Give zero or more seconds.
 * @see https://pubmed.ncbi.nlm.nih.gov/2921412/
 */
export function planHumanVocalize(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpression.IVocalize>,
): IAutoMovieMotionHumanPrepared {
  const { kind, hold }: AutoMovieMotionHumanExpression.IVocalize = context.params;
  const row: IVocal = VOCAL[kind];
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "prepare" | "voice" | "recover" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "prepare", length: row.rise, fixed: true, event: false },
      { name: "voice", length: hold ?? row.hold, fixed: true },
      { name: "recover", length: VOCAL_RECOVERY, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    family: kind,
    decisive: "voice",
    interrupts: RECOVERY_CUTS,
    parts: [
      AutoMovieMotionHumanPose.add(context, {
        phases,
        start: "start",
        end: "end",
        rise: row.rise,
        fall: VOCAL_RECOVERY,
        angles: row.angles,
      }),
    ],
  });
}

/** A staged vocal effort's fixed timing and peak pose. */
interface IVocal {
  rise: number;
  hold: number;
  angles: IAutoMovieMotionHumanPose.Angles;
}

const VOCAL: Readonly<Record<AutoMovieMotionHumanExpression.VocalKind, IVocal>> = {
  scream: {
    rise: 0.125,
    hold: 0.875,
    angles: {
      jaw: [29, 0, 0],
      head: [-10, 0, 0],
      chest: [-5, 0, 0],
      leftShoulder: [0, 5, 0],
      rightShoulder: [0, 5, 0],
    },
  },
  shout: {
    rise: 0.25,
    hold: 0.375,
    angles: { jaw: [18, 0, 0], head: [4, 0, 0], chest: [6, 0, 0] },
  },
};
