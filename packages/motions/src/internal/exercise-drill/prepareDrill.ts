import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { STANDING_WORKOUT_CUTS } from "../workout-planning/standing-workout/STANDING_WORKOUT_CUTS";
import { standingWorkoutUpright } from "../workout-planning/standing-workout/standingWorkoutUpright";
import { DRILL_SUPPORTED } from "./DRILL_SUPPORTED";
import type { IDrillOptions } from "./IDrillOptions";
import type { IDrillRow } from "./IDrillRow";

/**
 * Key a drill row over its bearing feet, as the standing workout rows are:
 * the repeated keys are the support's fit preferences on the entry soles.
 */
export function prepareDrill(
  context: IAutoMovieMotionHumanActionContext,
  row: IDrillRow,
  options: IDrillOptions,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const entry: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!entry.success) return entry;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
    row.feet,
  );
  if (!planted.success) return planted;
  const repeated: ReturnType<typeof AutoMovieMotionHumanPhases.repeat<IAutoMovieMotionHumanExerciseKey.IKey>> =
    AutoMovieMotionHumanPhases.repeat<IAutoMovieMotionHumanExerciseKey.IKey>(context, {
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
  if (!repeated.success) return repeated;
  const { phases, keys }: IAutoMovieMotionHumanPhases.IRepeated<IAutoMovieMotionHumanExerciseKey.IKey> = repeated.value;
  const prepared: ReturnType<typeof DRILL_SUPPORTED> = DRILL_SUPPORTED(context, {
    clocks: [phases],
    operands: [{
      type: "support",
      props: {
        contacts: row.feet.map(
          (
            side: AutoMovieHumanSide,
          ): IAutoMovieMotionHumanBase.ISupportContact<string> =>
            AutoMovieMotionHumanFoot.entryContact(context, side, row.point),
        ),
        keys: keys.map(
          (
            { time, value }: IAutoMovieMotionHumanPhases.IRepeatedKey<IAutoMovieMotionHumanExerciseKey.IKey>,
          ): IAutoMovieMotionHumanBase.ISupportKey<string> => ({
            time,
            posture: value,
            stop: true,
          }),
        ),
        balance: "free",
        ends: "standing",
      },
    }],
    // The shared table keeps its identity in every occurrence.
    interrupts: STANDING_WORKOUT_CUTS,
  });
  return repeated.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...repeated.warnings, ...(prepared.warnings ?? [])],
      };
}
