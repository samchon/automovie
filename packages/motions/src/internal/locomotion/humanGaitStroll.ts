import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { HUMAN_GAIT_STROLL } from "../../compose/locomotion/HUMAN_GAIT_STROLL";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { walk } from "./walk";

/*
 * Named ways of going somewhere on foot; the composition gives the destination.
 * Register the ones a film uses.
 *
 * A style whose speed is one of the walk's or the run's paces is a row of that
 * action: `stroll`, `hurry`, `trudge` and `swagger` fix the walk presets of the
 * same names (`AutoMovieMotionHumanGait.STROLL` and the others, provisional
 * until each style's study is read), and `jog` and `sprint` fix the run's pace
 * alone.
 *
 * A style whose speed no pace has runs the walk's stepping plan in a gait of
 * its own, as the run does, and counts as a walk wherever actions are told
 * apart by kind:
 *
 * - `march` keeps the drill's cadence, 120 steps a minute, and its step, 30
 *   inches (0.762 m) for every marcher, as the regulation prescribes one step
 *   to all so the ranks keep their dress (US Army TC 3-21.5, quick time). The
 *   cadence governs: the way is covered in the whole number of steps nearest it
 *   in drill steps, so over a way that is not a whole number of them the step
 *   gives and the cadence stays.
 * - `doubleTime` keeps 180 steps a minute on the same step, which is a jog's
 *   speed, so it is run in the jog's gait with the count kept.
 * - `prowl` is the sneak on deeply bent knees; `sad` and `proud` carry a mood in
 *   speed, arm swing and trunk; `limp` spares one leg, standing on it briefly;
 *   `drunk` is slow, unsteady in time and wanders off its line. All
 *   provisional, each constant saying what was read and what was not.
 * - `sneak` goes slower than the slow walk on shorter steps, with the pelvis
 *   lowered and the arms held close (provisional values; no study of stealthy
 *   gait has been read).
 */
/*
 * The stroll: the walk with the stroll preset's pace, step and arm swing
 * fixed (`HUMAN_GAIT_STROLL`, `AutoMovieMotionHumanGait.STROLL`).
 */
export const humanGaitStroll: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["gait"]["stroll"]
> = AutoMovieMotionHumanActionRow.of("stroll", walk, HUMAN_GAIT_STROLL);
