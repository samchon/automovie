import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanDrillRegulation } from "../templates/activity/IAutoMovieMotionHumanDrillRegulation";
import type { IAutoMovieMotionHumanWalkParams } from "../templates/locomotion/IAutoMovieMotionHumanWalkParams";

/** The parameter types of the Gait methods. */
/**
 * The parameters of the styled gaits: named ways of going somewhere on foot,
 * whose destination the composition gives.
 *
 * A styled gait runs the walk's stepping plan in a gait of its own, as the run
 * does, and counts as a walk wherever actions are told apart by kind:
 *
 * - `march` keeps the drill regulation's cadence and step, 120 steps a minute and
 *   30 inches (0.762 m) in quick time, the same step for every marcher (US Army
 *   TC 3-21.5). The cadence governs: the way is covered in the whole number of
 *   steps nearest it in drill steps, so over a way that is not a whole number
 *   of them the step gives and the cadence stays.
 * - `doubleTime` keeps 180 steps a minute on the same step, which is a jog's
 *   speed, so it is run in the jog's gait with the count kept.
 * - `prowl` is the sneak on deeply bent knees; `sad` and `proud` carry a mood in
 *   speed, arm swing and trunk; `limp` spares one leg, standing on it briefly;
 *   `drunk` is slow, unsteady in time and wanders off its line. All
 *   provisional, each constant saying what was read and what was not.
 * - `sneak` goes slower than the slow walk on shorter steps, with the pelvis
 *   lowered and the arms held close (provisional values; no study of stealthy
 *   gait has been read).
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export namespace IAutoMovieMotionHumanGait {
  /**
   * The side of a person an approach comes to: `front`, `left`, `right` or
   * `behind`, as `IAutoMovieMotionHumanApproach.IParams.from`.
   */
  export type ApproachSide = "front" | "left" | "right" | "behind";

  /**
   * Whether an approach follows a person where they go: `true` stops at the
   * place they come to rest, `"pace"` also matches their speed on the way, and
   * `false` reads them once where they are when it begins; as
   * `IAutoMovieMotionHumanApproach.IParams.track`, whose result is stated
   * there.
   */
  export type ApproachTrack = boolean | "pace";

  /**
   * What a styled gait leaves to the composition: the walk's destination,
   * waypoints, arrival heading and elbows.
   */
  export type IParams = Omit<
    IAutoMovieMotionHumanWalkParams,
    "pace" | "stride" | "armSwing"
  >;

  /**
   * What a march leaves to the composition: the walk's, and the regulation and
   * time it marches at.
   */
  export interface IMarch extends IAutoMovieMotionHumanGait.IParams {
    /**
     * The drill regulation; TC 3-21.5's quick time when absent.
     */
    regulation?: IAutoMovieMotionHumanDrillRegulation.Name;

    /**
     * The regulation's time by its own name (`ordinary`, `quick`...); its first
     * time when absent.
     */
    time?: string;
  }

  /** What a limp leaves to the composition: the walk's, and the leg spared. */
  export interface ILimp extends IAutoMovieMotionHumanGait.IParams {
    /** The leg spared; the right when absent. */
    side?: AutoMovieHumanSide;
  }
}
