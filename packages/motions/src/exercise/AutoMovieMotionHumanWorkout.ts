import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionHumanWorkoutLoad,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { prepareWorkoutDance } from "../internal/dance-choreography/prepareWorkoutDance";
import { prepareFloorWorkoutHold } from "../internal/workout-planning/prepareFloorWorkoutHold";
import { prepareMountainPose } from "../internal/workout-planning/prepareMountainPose";
import { prepareStandingExercise } from "../internal/workout-planning/prepareStandingExercise";
import { prepareStandingWorkout } from "../internal/workout-planning/prepareStandingWorkout";
import { workoutDeadHang } from "../internal/workout/workoutDeadHang";
import { workoutHangRings } from "../internal/workout/workoutHangRings";
import type { AutoMovieMotionHumanApparatus } from "./AutoMovieMotionHumanApparatus";

/** Standing workouts, staged floor holds and fixed apparatus hangs. */
export namespace AutoMovieMotionHumanWorkout {
  /** Rows performed on the entry stance with no loaded-bar constraint. */
  export type Standing =
    | "arabesque"
    | "armCircles"
    | "backSquat"
    | "bentOverRow"
    | "calfRaise"
    | "chestStretch"
    | "chestTrap"
    | "closedHold"
    | "curl"
    | "deadlift"
    | "frontRaise"
    | "frontSquat"
    | "gobletSquat"
    | "goodMorning"
    | "header"
    | "kettlebellSwing"
    | "lateralRaise"
    | "legSwings"
    | "lowBlock"
    | "overheadPress"
    | "powerClean"
    | "risingBlock"
    | "romanianDeadlift"
    | "shrug"
    | "streetRock"
    | "thighTrap"
    | "tricepsExtension"
    | "tricepsStretch";

  /** Rows whose arms can carry a prop from one existing hand grip. */
  export type SingleHandLoad =
    | "bentOverRow"
    | "curl"
    | "frontRaise"
    | "lateralRaise"
    | "shrug"
    | "tricepsExtension";

  /** The workout rows that use a standing entry. */
  export interface IStanding {
    /** Selects the joint keys, cue names and provisional timing. */
    kind: Standing;

    /** Positive whole repetitions. Omit to use the row's default. */
    count?: number;

    /** Seconds to hold a stretch, arabesque or closed hold, at least zero. */
    hold?: number;

    /** Keep the last exercise pose through the end when true. */
    stay?: boolean;

    /** Tempo of the moving phases and scale of the holds. */
    manner?: IAutoMovieMotionManner;

    /** Unloaded entry. Choose a load-capable row to name a held prop. */
    load?: never;
  }

  /** A row with a prop already held in one hand at entry. */
  export interface ILoaded extends Omit<IStanding, "kind" | "load"> {
    /** The row, one whose arms can carry the held prop. */
    kind: SingleHandLoad;

    /** The prop and the hand that already holds it. */
    load: Pick<IAutoMovieMotionHumanWorkoutLoad.IParams, "prop" | "hand">;
  }

  /** A floor hold entered near its supported pose. */
  export interface IFloorHold {
    /** Plank bears on the toe tips, downward dog on the soles. */
    kind: "plank" | "downwardDog";

    /** The two palm stations. Each frame's +Y points out of the floor. */
    palms: IContacts;

    /** The two toe or sole stations, with the same frame convention. */
    feet: IContacts;

    /** Seconds to settle, greater than zero. */
    approach: number;

    /** Seconds to hold, greater than zero. */
    hold: number;
  }

  /** Left and right material contact stations. */
  export interface IContacts {
    /** The left station. */
    left: IAutoMovieMotionFrameTarget;

    /** The right station. */
    right: IAutoMovieMotionFrameTarget;
  }

  /** A stationary hang from two staged grips. */
  export type IHang = Omit<AutoMovieMotionHumanApparatus.IHold, "apparatus">;

  /**
   * The straight, solo figures of a beat-locked dance: a floor pattern the
   * feet walk, or the hips bouncing or swaying over planted feet.
   */
  export type IDance = IDanceSteps | IDancePlanted;

  /** A floor pattern walked by the feet. */
  export interface IDanceSteps extends Pick<
    IAutoMovieMotionHumanDance.IParams,
    "bpm" | "count" | "lock" | "side" | "manner"
  > {
    /** The pattern: a lateral step-touch or a six-step box. */
    kind: "stepTouch" | "boxStep";
  }

  /** The hips moving on each beat over both feet planted. */
  export interface IDancePlanted extends Pick<
    IAutoMovieMotionHumanDance.IParams,
    "bpm" | "count" | "lock" | "side"
  > {
    /**
     * The figure: the hips dropping into the knees (`bounce`), or travelling
     * over each foot in turn (`sway`).
     */
    kind: "bounce" | "sway";

    /**
     * Metres the hips drop on each beat, or travel from the feet's centre
     * toward each foot; positive, and for a sway no more than half the
     * stance's width.
     */
    excursion: number;
  }

  /**
   * Step through a repeating lateral step-touch or six-step box, or bounce on
   * the spot.
   *
   * Each footprint is placed relative to its own entry foot. A forward step
   * is 0.35 of the hip height, and the box's side step opens the stance by
   * half a shoulder width. A foot swings over the last 80 % of the
   * preceding beat interval, a walking step's swing share, and lands on its
   * beat. In `bounce` both feet stay planted: the hips drop on each beat by
   * the `excursion` and rise to standing again by the next beat's lead-in.
   * The last beat opens a settled hold one beat long and admits cuts to
   * standing, walking or another dance. The figure starts on `side`, else
   * the dancer's dominant foot; the beat fixes the timing, and the
   * manner's extent scales a stepping figure's swing-foot lift. In `sway`
   * both feet stay planted too: the hips travel the `excursion` toward one
   * foot on each beat, alternating from `side`, leaving the middle through
   * the first beat and centring again by the end.
   *
   * @param context The standing entry, figure and tempo or score.
   * @returns The prepared figure with one beat cue per beat, and one footfall
   *   cue per landing of a stepping figure.
   * @throws {AutoMovieMotionHumanRefusal} For an invalid beat clock, an
   *   unplanted entry foot or an infeasible footfall; `parameter` on
   *   `excursion` for a planted figure's excursion that is not positive, or
   *   a sway's past one ankle.
   * @mechanics delegated
   */
  export function dance(
    context: IAutoMovieMotionHumanActionContext<IDance>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareWorkoutDance(context);
  }

  /**
   * Hold the yoga mountain pose on the standing base for ten seconds.
   *
   * The provisional hold is the historical mountain-pose row's fixed duration.
   * The stand's sway, support and cuts apply.
   *
   * @param context The occurrence with the stand's optional sway and support.
   * @returns The standing plan and its settled cue.
   * @throws {AutoMovieMotionHumanRefusal} As the standing plan refuses the entry.
   * @mechanics delegated
   */
  export function mountainPose(
    context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanStand.IParams, "hold">>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareMountainPose(context);
  }

  /**
   * Repeat a standing bodyweight exercise from quiet standing.
   *
   * - `squat`: lowers over both planted feet to the depth's thighs, 60, 45 or
   *   0 degrees above the horizontal, the shanks leaning 15, 25 or 35 degrees
   *   and the trunk pitching 15, 25 or 40, the arms rising ahead.
   * - `lunge`: the `side` foot (right when absent) swings a thigh and a shank
   *   ahead and lands at `plant<n>`; from `lower<n>` the hips come down until
   *   the lead thigh is level and the trailing knee hangs under its hip on
   *   the trailing foot's ball; the hips rise to `push<n>` and from
   *   `recover<n>` the foot swings back beside the other.
   * - `highKnees`: one knee rises per repetition until its thigh is level,
   *   alternating from `side`, the arms swinging opposite with bent elbows,
   *   the hips kept over the standing foot; after the last knee the act
   *   stands one more concentric span on both feet, from `settle`.
   * - `jumpingJack`: the feet jump apart to 1.5 half shoulder widths from the
   *   midline with the arms swept overhead and jump back together, each
   *   flight lifting the body 4 cm at `apexOut<n>` or `apexIn<n>`.
   *
   * Each repetition emits `eccentricStart<n>`, `bottom<n>`,
   * `concentricStart<n>` and `top<n>`, takes the tempo's eccentric, pause and
   * concentric seconds and pauses on top: 2-0-1 and 0.3 s for the squat and
   * the lunge, 0.35-0-0.35 and none for high knees, and for the jumping jack
   * 0.18 s flights, the flight of a 4 cm hop, 0.3 s apart and 0.3 s
   * together. Each moving span is its own trial of the performer's timing,
   * a novice's less regular than an elite's. A cut at `relax` into standing,
   * walking, a workout or another exercise keeps both feet. The angles and
   * seconds are provisional (ACSM's Guidelines, 11th ed.).
   *
   * @param context The standing entry and the exercise.
   * @returns The prepared repetitions with their cues and the feet's
   *   supports.
   * @throws {AutoMovieMotionHumanRefusal} `base` on a nonstanding or
   *   unplanted entry; `parameter` on a count that is not a positive whole
   *   number or a negative tempo span; and the support fit's refusals.
   * @mechanics delegated
   */
  export function exercise(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanExercise.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareStandingExercise(context);
  }

  /**
   * Run a keyed exercise cycle on a standing entry.
   *
   * Each repetition emits its departure and arrival cues in order with a
   * one-based suffix, such as `lower1`, `bottom1`, `rise1`, `top1`.
   * `enter` sets up the first pose. `release` returns to the entry unless
   * `stay` is set. At `relax`, cuts to `stand`, `walk` and `workout`
   * keep the stance foot. Start with both feet planted on level ground.
   * The closed hold is a solo ballroom pose. The soccer rows stage the
   * body around a contact cue. Arabesque, leg swings and thigh trap bear
   * on the left foot. Calf raises bear through the balls of the feet. Other
   * rows keep both feet planted. Power clean keys show an unloaded lift
   * with separate extension, catch and standing rack cues. A named load
   * follows its existing grip.
   *
   * Row angles and nominal seconds are the workout table's provisional
   * staging values from ACSM's Guidelines, 11th ed., and NSCA's Essentials
   * of Strength Training and Conditioning, 4th ed. Manner scales moving
   * phases and holds through the shared phase clock.
   *
   * @param context The performer, standing entry and selected exercise.
   * @returns The prepared exercise, including its cues and support windows.
   * @throws {AutoMovieMotionHumanRefusal} `base` on a nonstanding entry or
   *   an unplanted entry foot,
   *   `parameter` on an invalid count or negative hold, `reach` on a
   *   stance beyond the contact fit, and `affordance` on a load absent
   *   from its named hand.
   * @mechanics delegated
   */
  export function workout(
    context: IAutoMovieMotionHumanActionContext<IStanding | ILoaded>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareStandingWorkout(context);
  }

  /**
   * Retain a staged straight-arm plank or downward dog.
   *
   * Stage the entry near the pose with both palms and feet close to their
   * stations. The four contacts bear throughout. A plank uses the toe tips
   * and downward dog uses the soles. The fit keeps the entry shape close to
   * the named stations. It ends on a leaning base at `held` with no cuts.
   * The approach and hold are fixed scene seconds.
   *
   * @param context The staged pose, floor frames and fixed clock.
   * @returns The prepared floor hold and its four support windows.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for nonpositive
   *   approach or hold, `reach` if the stations cannot be reached together,
   *   or `base` if the fitted body is outside its support polygon.
   * @mechanics delegated
   */
  export function floorHold(
    context: IAutoMovieMotionHumanActionContext<IFloorHold>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareFloorWorkoutHold(context);
  }

  /**
   * Hold the body at arm's length from a bar with two fixed grip sites.
   *
   * Stage the entry close to the dead hang. Use distinct reachable sites on
   * the same bar. `supported` opens both grips and `held` marks the
   * end of the fixed hold. A cut at `held` retains both grips.
   *
   * @param context The staged dead hang, both grip sites and the fixed clock.
   * @returns The prepared static bar hang.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for nonpositive
   *   approach or hold or a site on the performer, and `reach` when both
   *   grips cannot be reached together.
   * @mechanics delegated
   */
  export function deadHang(
    context: IAutoMovieMotionHumanActionContext<IHang>,
  ): IAutoMovieMotionHumanPrepared {
    return workoutDeadHang(context);
  }

  /**
   * Settle into a hang from two still rings and retain both grips.
   *
   * Stage the performer close to the suspended pose, with each ring's
   * own grip site reachable overhead. `supported` opens both grips and
   * `held` marks the end of the hold. The approach and hold are fixed
   * seconds. A cut at `held` preserves the grips.
   *
   * @param context The staged performer, ring sites and fixed seconds.
   * @returns The prepared two-grip hang.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for nonpositive
   *   approach or hold or a site on the performer, and `reach` when both
   *   grips cannot be reached together.
   * @mechanics delegated
   */
  export function hangRings(
    context: IAutoMovieMotionHumanActionContext<IHang>,
  ): IAutoMovieMotionHumanPrepared {
    return workoutHangRings(context);
  }
}
