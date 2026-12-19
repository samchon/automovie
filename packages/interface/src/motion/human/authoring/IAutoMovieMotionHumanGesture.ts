import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanOperand } from "../../command/IAutoMovieMotionHumanOperand";
import type { IAutoMovieMotionFrameTargetProportional } from "../../frame/IAutoMovieMotionFrameTargetProportional";
import type { IAutoMovieMotionManner } from "../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionTarget } from "../../target/IAutoMovieMotionTarget";
import type { IAutoMovieMotionHumanBalance } from "../balance/IAutoMovieMotionHumanBalance";
import type { IAutoMovieMotionHumanHandShape } from "../hand/IAutoMovieMotionHumanHandShape";
import type { IAutoMovieMotionHumanEffort } from "../templates/interaction/IAutoMovieMotionHumanEffort";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanGestureStroke } from "./IAutoMovieMotionHumanGestureStroke";

/**
 * Author a communicative movement of the hands, head or trunk, such as a wave
 * or a nod.
 *
 * The movement reaches its first position at `strokeStart`, finishes its
 * meaningful stroke at `strokeEnd`, holds there if requested, and returns
 * toward rest from `retract`. `prepare` marks the action's start. Cut away
 * before or after the stroke where the next action admits it. Join another
 * gesture from `retract` to make a continuous gesture sequence.
 *
 * The gesture moves only its own parts, over a stand, a walk, a seat or a ride.
 * The hands it moves must be free.
 *
 * The phases follow Kendon (1980) and McNeill's Hand and Mind (1992).
 */
export namespace IAutoMovieMotionHumanGesture {
  /** The named boundaries of a gesture's phases. */
  export type Phase = "prepare" | "strokeStart" | "strokeEnd" | "retract";

  /** The instants a gesture's operations name. */
  export type Instant = "start" | Phase | "end";

  /**
   * A gesture as its phases and the operations on them.
   *
   * Bind the clock as a sequence and the operations as one group of operands.
   */
  export interface IStroke {
    /** The phases, timed by the hands' travel, the repetitions and the hold. */
    clock: IAutoMovieMotionHumanPhases.ISequence<Phase>;

    /** What the hands, the head and the trunk do on those phases. */
    operations: readonly IAutoMovieMotionHumanOperand<Instant>[];
  }

  /**
   * A place of the air around the performer, from the floor under the root, in
   * distances that can follow the performer's own body.
   */
  export interface IPlace {
    /** Toward the acting hand's side; negative is across the midline. */
    out: IAutoMovieMotionFrameTargetProportional.IDistance;

    /** Upward. */
    up: IAutoMovieMotionFrameTargetProportional.IDistance;

    /** Ahead. */
    forward: IAutoMovieMotionFrameTargetProportional.IDistance;
  }

  /**
   * Parameters of a gesture: which gesture, which hand, what it points at or
   * touches, how many strokes, the hold, a bow's depth and the movement
   * quality.
   */
  export interface IParams {
    /** How the body keeps its balance; its own posture when absent. */
    balance?: IAutoMovieMotionHumanBalance;

    /** The gesture. */
    kind: IAutoMovieMotionHumanGestureStroke.Kind;

    /** The hand of a one-hand gesture; the performer's dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /** What to point at; required by `point`. */
    target?: IAutoMovieMotionTarget;

    /** The face region a `touchFace` reaches; `forehead` when absent. */
    region?: IAutoMovieMotionHumanGestureStroke.FaceRegion;

    /**
     * Stroke repetitions (waves, nods, claps). The gesture's own count when
     * absent (three for a wave, two for a nod, four for a clap). Required by
     * `fistPump`, which has no measured count of its own.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count?: number;

    /**
     * Where a `fistPump` holds its fist and how far each pump drops it.
     * Required by `fistPump` and read by no other kind: no measured fist pump
     * fixes its place or size, so the scene states them.
     */
    pump?: IParamsPump;

    /**
     * Post-stroke hold in seconds. It begins at `strokeEnd` and ends at
     * `retract`; the hand retracts at once when absent.
     *
     * @minimum 0
     */
    hold?: number;

    /**
     * A bow's forward pitch in degrees, at most 82.2 (Kawabata et al. 2009).
     * For `bow` only; 30 when absent.
     *
     * @maximum 82.2
     * @exclusiveMinimum 0
     */
    depth?: number;

    /**
     * Laban Effort. `time` changes the length of the moving phases. `weight` and
     * `flow` set the gesture's size. The performer's style applies when absent.
     */
    effort?: IAutoMovieMotionHumanEffort.IEffort;

    /**
     * Degrees the moving hands are turned in the plane of their own palms from
     * the gesture's attitude, the thumb's side rising for a positive turn. A
     * quarter turn stands a held-out fist's thumb up and the opposite one points
     * it down. No turn when absent.
     */
    turn?: number;

    /**
     * A hand shape with a meaning of its own, taken by the moving hands in
     * place of the gesture's working shape: a thumbs up, an OK ring, a V, a
     * count; the gesture's own shape when absent.
     */
    shape?: IAutoMovieMotionHumanHandShape.Emblem;

    /**
     * A digit of `shape` aimed straight at the world's up or down, the palm
     * facing as the gesture has it as far as the digit allows. No aim when
     * absent.
     */
    aim?: IParamsAim;

    /**
     * How much repeats of the gesture differ. `variation` scales the spread and
     * `consistency` replaces the performer's skill for it. No spread when
     * `variation` is absent or 0.
     */
    manner?: Pick<IAutoMovieMotionManner, "variation" | "consistency">;
  }

  /** The fist pump of {@link IParams}. */
  export interface IParamsPump {
    /** The fist's held place, which each pump rises back to. */
    place: IPlace;

    /**
     * How far the fist drops below `place` on each pump, in arm lengths (upper
     * arm plus forearm).
     *
     * @exclusiveMinimum 0
     */
    drop: number;
  }

  /** The aim object of {@link IParams}. */
  export interface IParamsAim {
    /** Digit extended for the directed hand gesture. */
    digit: "thumb" | "forefinger";

    /** Whether that digit points upward or downward. */
    toward: "up" | "down";
  }
}
