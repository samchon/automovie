import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { STANDING_WORKOUT_CUTS } from "../workout-planning/standing-workout/STANDING_WORKOUT_CUTS";
import { standingWorkoutUpright } from "../workout-planning/standing-workout/standingWorkoutUpright";
import type { IDrillRow } from "./IDrillRow";

/** The occurrence's choices over a drill row. */
export interface IDrillOptions {
  /** Positive whole repetitions; the row's own when absent. */
  count?: number;

  /** Seconds each held arrival lasts, at least 0; the row's own when absent. */
  hold?: number;

  /** Keep the last pose through the end. */
  stay?: boolean;

  /** Tempo of the moves and scale of the holds. */
  manner?: IAutoMovieMotionManner;
}

/**
 * Key a drill row over its bearing feet, as the standing workout rows are:
 * the repeated keys are the support's fit preferences on the entry soles.
 */
export function prepareDrill(
  context: IAutoMovieMotionHumanActionContext,
  row: IDrillRow,
  options: IDrillOptions,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context, row.feet);
  const { phases, keys }: IAutoMovieMotionHumanPhases.IRepeated<IAutoMovieMotionHumanExerciseKey.IKey> =
    AutoMovieMotionHumanPhases.repeat(context, {
      enter: { name: "enter", length: row.approach },
      ...(row.approach === 0 ? {} : { first: row.first }),
      count: options.count ?? row.count,
      steps: row.steps,
      hold: options.hold,
      end: "relax",
      ...(options.stay === true
        ? {}
        : {
            release: { name: "release", length: row.approach },
            ...(row.approach === 0
              ? {}
              : { last: standingWorkoutUpright(context.entry.posture.joints) }),
          }),
      manner: options.manner,
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.support(context, {
      phases,
      contacts: row.feet.map(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.ISupportContact<string> =>
          AutoMovieMotionHumanFoot.entryContact(context, side, row.point),
      ),
      keys: keys.map(
        ({ time, value }): IAutoMovieMotionHumanBase.ISupportKey<string> => ({
          time,
          posture: value,
          stop: true,
        }),
      ),
      balance: "free",
      ends: "standing",
    }),
    parts: [],
    interrupts: STANDING_WORKOUT_CUTS,
  });
}
