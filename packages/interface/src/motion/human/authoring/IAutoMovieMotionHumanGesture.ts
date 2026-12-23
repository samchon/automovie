import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanOperand } from "../../command/IAutoMovieMotionHumanOperand";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetProportional } from "../../frame/IAutoMovieMotionFrameTargetProportional";
import type { IAutoMovieMotionHumanHandShape } from "../hand/IAutoMovieMotionHumanHandShape";
import type { IAutoMovieMotionHumanTemplateParams } from "../templates/IAutoMovieMotionHumanTemplateParams";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanReachTiming } from "../timing/IAutoMovieMotionHumanReachTiming";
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
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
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
   * One gesture. Its `kind` decides which parameters it takes, and it requires
   * every one that the compiler cannot derive.
   */
  export type IParams =
    | IPoint
    | ITouchFace
    | IOneHand
    | IOneHandRepeated
    | IFistPump
    | IPalmsTogether
    | ITwoHands
    | ITwoHandsRepeated
    | INod
    | IShakeHead
    | IChinLift
    | IBow
    | ITrunk;

  /** What every gesture states. */
  export interface IGesture extends IAutoMovieMotionHumanTemplateParams {
    /** The gesture. */
    kind: IAutoMovieMotionHumanGestureStroke.Kind;

    /**
     * Seconds from `strokeEnd` to `retract`, held still.
     *
     * @minimum 0
     */
    hold: number;
  }

  /** What every gesture of the hands states. */
  export interface IHands extends IGesture {
    /**
     * Seconds or steady pace from rest to the stroke. The performer's
     * `style.transport` when absent.
     */
    approach?: IAutoMovieMotionHumanReachTiming;

    /** Seconds or steady pace from the stroke back to rest. `approach` when absent. */
    retract?: IAutoMovieMotionHumanReachTiming;

    /**
     * Degrees the moving hands are turned in the plane of their own palms from
     * the gesture's attitude, the thumb's side rising for a positive turn. A
     * straight thumb lies oblique to that side, so a turn alone does not stand it
     * upright. No turn when absent.
     */
    turn?: number;

    /**
     * A hand shape with a meaning of its own, taken by the moving hands in
     * place of the gesture's working shape. The gesture's own shape when absent.
     */
    shape?: IAutoMovieMotionHumanHandShape.Emblem;
  }

  /** What a gesture states whose head or trunk reaches one attitude and leaves it. */
  export interface IBody extends IGesture {
    /**
     * Seconds from the entered posture to the stroke.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /**
     * Seconds from the stroke back to the entered posture. `approach` when
     * absent.
     *
     * @exclusiveMinimum 0
     */
    retract?: number;
  }

  /** The repetitions of a gesture that repeats its stroke. */
  export interface IRepeated {
    /**
     * The repetitions of the stroke.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /**
     * Seconds of one repetition, out and back.
     *
     * @exclusiveMinimum 0
     */
    cycle: number;
  }

  /** Point the forefinger at a target. */
  export interface IPoint extends IHands {
    kind: "point";

    /** The pointing arm. */
    side: AutoMovieHumanSide;

    /** What the finger points at. */
    target: IAutoMovieMotionFrameTarget;
  }

  /** Hold the forefinger on a region of the face. */
  export interface ITouchFace extends IHands {
    kind: "touchFace";

    /** The touching hand. */
    side: AutoMovieHumanSide;

    /** The region it touches. */
    region: IAutoMovieMotionHumanGestureStroke.FaceRegion;
  }

  /** Make a gesture of one hand that does not repeat. */
  export interface IOneHand extends IHands {
    kind: "raiseHand" | "stopPalm" | "thumbsDown";

    /** The gesturing hand. */
    side: AutoMovieHumanSide;
  }

  /** Make a gesture of one hand that repeats. */
  export interface IOneHandRepeated extends IHands, IRepeated {
    kind: "wave" | "beckon" | "pushGlasses" | "scratchHead";

    /** The gesturing hand. */
    side: AutoMovieHumanSide;
  }

  /** Pump one fist at a stated place. The fist keeps its own shape and attitude. */
  export interface IFistPump extends Omit<IHands, "turn" | "shape">, IRepeated {
    kind: "fistPump";

    /** The pumping arm. */
    side: AutoMovieHumanSide;

    /** Where the fist is held and how far each pump drops it. */
    pump: IParamsPump;
  }

  /** Press both palms together. */
  export interface IPalmsTogether extends Omit<IHands, "turn" | "shape"> {
    kind: "palmsTogether";

    /** The position and attitude of the joined palms. */
    site: IAutoMovieMotionFrameTarget;
  }

  /** Make a gesture of both hands that does not repeat. */
  export interface ITwoHands extends IHands {
    kind: "palmsUp" | "shrug";
  }

  /** Make a gesture of both hands that repeats. */
  export interface ITwoHandsRepeated extends IHands, IRepeated {
    kind: "clap" | "rubHands" | "cheer";
  }

  /** The repetitions of a head movement that swings about the entered attitude. */
  export interface IHeadSwing extends IGesture, IRepeated {
    /**
     * The share of a repetition's size that the next one keeps, so the movement
     * dies away. Every repetition is as large as the first when absent.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    keep?: number;
  }

  /** Nod. The head starts and ends each repetition at the entered attitude. */
  export interface INod extends IHeadSwing {
    kind: "nod";

    /** How far each joint bends forward at the bottom of a nod. */
    swing: IHeadShare;
  }

  /**
   * Shake the head. Each repetition turns to one side, across to the other and
   * back.
   */
  export interface IShakeHead extends IHeadSwing {
    kind: "shakeHead";

    /** The side the head turns to first. */
    side: AutoMovieHumanSide;

    /** How far each joint turns to either side. */
    swing: IHeadShare;
  }

  /** Lift the chin once. */
  export interface IChinLift extends IBody {
    kind: "chinLift";

    /** How far each joint bends back. */
    lift: IHeadShare;
  }

  /** What each joint gives to a movement of the head, degrees. */
  export interface IHeadShare {
    /**
     * The head's own joint.
     *
     * @exclusiveMinimum 0
     */
    head: number;

    /**
     * The neck. Still when absent.
     *
     * @minimum 0
     */
    neck?: number;

    /**
     * The upper trunk, which joins only an emphatic movement. Still when absent.
     *
     * @minimum 0
     */
    chest?: number;
  }

  /** Bow from the hips and the trunk. */
  export interface IBow extends IBody {
    kind: "bow";

    /**
     * Forward pitch in degrees, at most 82.2 (Kawabata et al. 2009).
     *
     * @maximum 82.2
     * @exclusiveMinimum 0
     */
    depth: number;
  }

  /** Change the carriage of the trunk and the shoulders. */
  export interface ITrunk extends IBody {
    kind: "squareShoulders" | "slump";
  }

  /** The place and the travel of a fist pump. */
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
}
