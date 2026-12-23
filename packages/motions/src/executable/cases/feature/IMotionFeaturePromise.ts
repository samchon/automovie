import type {
  AutoMovieFacialControlChannel,
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/**
 * One outcome an action promises, as an observer of the film could check it.
 *
 * | Promise | Example |
 * | --- | --- |
 * | `order` | The giver lets go after the receiver holds |
 * | `last` | The plank is held two seconds |
 * | `meet` | The rim of the cup meets the mouth |
 * | `travel` | The hips go down at least a hand's breadth in a squat |
 * | `turned` | The ball of the foot lies where the turn about the heel takes it |
 * | `aim` | The eyes face the target while the aimed movement opens |
 * | `faces` | The palm faces the floor when it pushes the ball down |
 * | `apart` | The hands stand a shoulder's width apart |
 * | `past` | The thumb's tip is above the knuckles |
 * | `bend` | The knee is bent past 90 degrees at the bottom |
 * | `show` | The brows are up at the top of a greeting |
 * | `height` | Both feet are off the floor at the apex |
 * | `contact` | The right hand holds the bottle from the grip on |
 * | `bears` | Three limbs hold the ladder at every second of a climb |
 * | `custody` | The receiver carries the ball after the catch |
 * | `launch` | The throwing hand sends the ball to the mark |
 * | `touches` | The hand comes down on the shoulder three times |
 * | `circles` | The crown goes round twice in a neck roll |
 * | `swings` | The club goes back twice in a waggle |
 * | `extreme` | The hips are lowest on every beat of a bounce |
 * | `lands` | A foot comes to rest on every beat of a box step |
 * | `fastest` | The racket hand is fastest inside the swing |
 * | `widest` | The thumb and the forefinger stand farthest apart on the last third of a reach |
 * | `stays` | The bottle does not slip in the hand that carries it |
 * | `wraps` | All five digits lie on the bottle once the grip is closed |
 * | `clears` | The arm goes round the bottle on its way to the grip |
 * | `scatter` | A novice's repeats of one wave differ more than an elite's |
 * | `end` | The body ends standing |
 * | `refuse` | A leap past the body's power is refused on `to` |
 */
export type IMotionFeaturePromise =
  | IMotionFeaturePromise.IOrder
  | IMotionFeaturePromise.ILast
  | IMotionFeaturePromise.IMeet
  | IMotionFeaturePromise.ITravel
  | IMotionFeaturePromise.ITurned
  | IMotionFeaturePromise.IAim
  | IMotionFeaturePromise.IFaces
  | IMotionFeaturePromise.IApart
  | IMotionFeaturePromise.IPast
  | IMotionFeaturePromise.IBend
  | IMotionFeaturePromise.IShow
  | IMotionFeaturePromise.IHeight
  | IMotionFeaturePromise.IContact
  | IMotionFeaturePromise.IBears
  | IMotionFeaturePromise.ICustody
  | IMotionFeaturePromise.ILaunch
  | IMotionFeaturePromise.ITouches
  | IMotionFeaturePromise.ICircles
  | IMotionFeaturePromise.ISwings
  | IMotionFeaturePromise.IExtreme
  | IMotionFeaturePromise.ILands
  | IMotionFeaturePromise.IFastest
  | IMotionFeaturePromise.IWidest
  | IMotionFeaturePromise.IStays
  | IMotionFeaturePromise.IWraps
  | IMotionFeaturePromise.IClears
  | IMotionFeaturePromise.IScatter
  | IMotionFeaturePromise.IEnd
  | IMotionFeaturePromise.IRefuse;

/** The variants of {@link IMotionFeaturePromise}. */
export namespace IMotionFeaturePromise {
  /**
   * Every instant exists, none comes before the one ahead of it, and the last
   * comes after the first, so an action whose events all fall together fails.
   */
  export interface IOrder {
    /** An order of events. */
    type: "order";

    /** The instants in their promised order, at least two. */
    instants: readonly IMotionFeatureCase.Instant[];
  }

  /** The seconds between two instants lie within a range. */
  export interface ILast extends IRange {
    /** A length of time. */
    type: "last";

    /** The first instant. */
    from: IMotionFeatureCase.Instant;

    /** The last instant. */
    to: IMotionFeatureCase.Instant;
  }

  /** Two points coincide. */
  export interface IMeet {
    /** A coincidence. */
    type: "meet";

    /** One point, such as the tool's working site. */
    a: IMotionFeaturePoint;

    /** The point it meets. */
    b: IMotionFeaturePoint;

    /** When they meet. */
    during: IMotionFeatureCase.Span;

    /**
     * Metres they may lie apart. Omission uses the compiler's site tolerance.
     * State another distance only when the action or its cited source does.
     *
     * @minimum 0
     */
    within?: number;

    /**
     * `floor` compares their places on the floor alone, such as hips over a
     * mark. `surface` compares only how far `a` stands off the surface of `b`,
     * such as a palm that strokes along an arm. The whole distance when absent.
     */
    on?: "floor" | "surface";

    /**
     * Whether they meet at some instant of an interval, as a thrown ball passes its
     * mark, and not all through it.
     */
    once?: true;

    /**
     * Whether the two surfaces also lie flat on each other, facing opposite
     * ways within the compiler's site attitude tolerance, as for a palm on a mat, a
     * sole on a step. Not judged when absent.
     */
    flat?: true;
  }

  /**
   * A point moves between two instants, so an action that does not move it
   * fails: the hips go down in a squat, a hand rises in a press.
   */
  export interface ITravel extends IBodyRange {
    /** A displacement. */
    type: "travel";

    /** The point that moves. */
    point: IMotionFeaturePoint;

    /** Where it starts. */
    from: IMotionFeatureCase.Instant;

    /** Where it ends. */
    to: IMotionFeatureCase.Instant;

    /**
     * What is measured: `distance`, the straight metres between the two places;
     * `floor`, those across the floor alone; `height`, the metres it rises,
     * negative when it falls. `distance` when absent.
     */
    measure?: "distance" | "floor" | "height";

    /**
     * Measure the metres it goes along this unit vector of the world instead,
     * negative when it goes the other way.
     */
    along?: IAutoMovieVector3;

    /**
     * `angle` reads the range as the degrees between the straight way from the
     * one place to the other and `along`, from 0 to 180. Metres when absent.
     */
    as?: "angle";
  }

  /**
   * A point lies on the floor where a turn about an upright axis takes another
   * place, so a foot that pivots about its heel must bring its ball to the end of
   * that turn and nowhere else. Heights do not count.
   */
  export interface ITurned {
    /** A turned place. */
    type: "turned";

    /** The point that arrives. */
    point: IMotionFeaturePoint;

    /** When it has arrived. */
    to: IMotionFeatureCase.Instant;

    /** The place that is turned: where this point lies at `from`. */
    of: IMotionFeaturePoint;

    /** When the turned place is read. */
    from: IMotionFeatureCase.Instant;

    /** What the upright axis passes through, read at its own instant. */
    about: {
      /** The point under the axis. */
      point: IMotionFeaturePoint;

      /** When that point is read. */
      at: IMotionFeatureCase.Instant;
    };

    /** The turn in degrees, positive from the world's +Z towards its +X. */
    degrees: number;

    /**
     * What is added after the turn along the world's axes, as shares of the first
     * performer's lengths; nothing when absent.
     */
    offset?: Partial<Record<"x" | "z", Partial<Record<keyof IAutoMovieBodyMeasure, number>>>>;

    /**
     * Metres it may lie away. Omission uses the compiler's site tolerance.
     *
     * @minimum 0
     */
    within?: number;
  }

  /**
   * A joint faces a point: the angle, in degrees, between the joint's forward
   * axis (its local +Z) and the line from the joint to the point lies within a
   * range. An eye that looks at a target faces it.
   */
  export interface IAim extends IRange {
    /** A facing. */
    type: "aim";

    /** The bone that faces; its own forward axis is read. */
    bone: AutoMovieHumanoidBone;

    /** Whose bone; the first performer when absent. */
    subject?: string;

    /** What it faces. */
    at: IMotionFeaturePoint;

    /** When it is judged. */
    during: IMotionFeatureCase.Span;
  }

  /**
   * The surface at a point faces a direction: the angle, in degrees, between its
   * outward normal and the direction lies within a range. A joint, a root and a
   * centre of mass have no surface, so they fail.
   */
  export interface IFaces extends IRange {
    /** The facing of a surface. */
    type: "faces";

    /** The place on skin or on a prop. */
    point: IMotionFeaturePoint;

    /** The direction, a unit vector of the world. */
    toward: IAutoMovieVector3;

    /** When it is judged. */
    during: IMotionFeatureCase.Span;
  }

  /** The metres between two points lie within a range. */
  export interface IApart extends IBodyRange {
    /** A distance. */
    type: "apart";

    /** One point. */
    a: IMotionFeaturePoint;

    /** The other point. */
    b: IMotionFeaturePoint;

    /** When it is judged. */
    during: IMotionFeatureCase.Span;

    /** `floor` measures across the floor alone; heights count when absent. */
    on?: "floor";
  }

  /**
   * One point lies past another along a world direction by metres within a range,
   * so a thumb held up fails where a thumb held down is promised, and a left hand
   * where the right one is. As a share of the distance between them it says which
   * way the line from `of` to `point` points for a body of any size, such as
   * fingers that point up within 45 degrees.
   */
  export interface IPast extends IBodyRange {
    /** A signed offset. */
    type: "past";

    /** The point. */
    point: IMotionFeaturePoint;

    /** What it is past. */
    of: IMotionFeaturePoint;

    /** The direction, a unit vector of the world. */
    along: IAutoMovieVector3;

    /**
     * `share` reads the range as the cosine of the angle between the line and
     * the direction, from -1 to 1. Metres when absent.
     */
    as?: "share";

    /** When it is judged. */
    during: IMotionFeatureCase.Span;
  }

  /** A joint's displayed clinical angle, in degrees, lies within a range. */
  export interface IBend extends IRange {
    /** A joint angle. */
    type: "bend";

    /** Whose; the first performer when absent. */
    subject?: string;

    /** The bone that starts at the joint, such as `leftLowerLeg` for a knee. */
    bone: AutoMovieHumanoidBone;

    /** The clinical axis. */
    axis: "flexion" | "abduction" | "twist";

    /**
     * Judge the angle's change since this instant instead of the angle itself,
     * as an arm is let out from its quiet stance. The angle when absent.
     */
    since?: IMotionFeatureCase.Instant;

    /** When it is judged. */
    during: IMotionFeatureCase.Span;
  }

  /**
   * A channel of the face has a weight within a range. The film lists every
   * channel an action names at every second, so a channel it does not list was
   * never moved and fails the promise.
   */
  export interface IShow extends IRange {
    /** A facial channel. */
    type: "show";

    /** Whose; the first performer when absent. */
    subject?: string;

    /** The channel, whose weight lies in `[0, 1]`. */
    channel: AutoMovieFacialControlChannel;

    /**
     * Whether the action promises to leave the channel alone, as a wink does the
     * other cheek. A channel the film does not list then rests at 0.
     */
    untouched?: true;

    /** When it is judged. */
    during: IMotionFeatureCase.Span;
  }

  /**
   * The lowest point of these bones' bodies lies within a range of metres above
   * the world's floor. It must lie above `minimum`, not on it, so 0 asks the
   * bones to be off the floor.
   */
  export interface IHeight extends IRange {
    /** A height. */
    type: "height";

    /** Whose; the first performer when absent. */
    subject?: string;

    /** The bones whose lowest point is read, at least one. */
    bones: readonly AutoMovieHumanoidBone[];

    /** When it is judged. */
    during: IMotionFeatureCase.Span;
  }

  /**
   * At every reading at least so many of these parts bear on a thing, whichever
   * they are: three limbs on a ladder, one foot on the ground in a walk.
   */
  export interface IBears {
    /** A count of supports. */
    type: "bears";

    /** Whose; the first performer when absent. */
    subject?: string;

    /** The parts that may bear. */
    parts: readonly IAutoMovieMotionHumanPreparedContact["part"][];

    /**
     * How many of them do.
     *
     * @minimum 1
     */
    least: number;

    /** The props, people or the ground they may bear on; anything when absent. */
    on?: readonly string[];

    /** When it is judged. */
    during: IMotionFeatureCase.Span;
  }

  /** A declared contact is open or absent. */
  export interface IContact {
    /** A contact. */
    type: "contact";

    /** Whose; the first performer when absent. */
    subject?: string;

    /** The part that bears. */
    part: IAutoMovieMotionHumanPreparedContact["part"];

    /** The kind of contact; any when absent. */
    kind?: IAutoMovieMotionHumanPreparedContact["kind"];

    /** The prop or person it bears on; anything when absent. */
    with?: string;

    /** Whether the contact is open, or no such contact is. */
    open: boolean;

    /** When it is judged. */
    during: IMotionFeatureCase.Span;
  }

  /** Retained ownership is independent of hand contact during a transfer. */
  export interface ICustody {
    type: "custody";
    subject: string;
    prop: string;
    during: IMotionFeatureCase.Span;
  }

  /**
   * The hand itself sends a prop on its way. Just before it lets go the prop
   * already moves within a tenth of the speed it leaves with, and with that
   * motion gravity alone would take it to the target, so a prop that is given its
   * speed only once the hand has opened fails.
   */
  export interface ILaunch {
    /** A launch. */
    type: "launch";

    /** Whose hand; the first performer when absent. */
    subject?: string;

    /** The prop. */
    prop: string;

    /** When it is let go. */
    from: IMotionFeatureCase.Instant;

    /** Where it is sent. */
    target: IMotionFeaturePoint;

    /** When it gets there. */
    to: IMotionFeatureCase.Instant;

    /**
     * Metres by which it may miss.
     *
     * @minimum 0
     */
    within: number;
  }

  /**
   * One point comes down on another a number of times. It has come down when it
   * lies within the limit after it was farther away than twice the limit, so a
   * point that already lies there at the first instant has not come down, and one
   * that rests there does so once.
   */
  export interface ITouches {
    /** A count of touches. */
    type: "touches";

    /** The point that comes down, such as a palm. */
    a: IMotionFeaturePoint;

    /** Where it comes down. */
    b: IMotionFeaturePoint;

    /**
     * How many times.
     *
     * @type uint
     */
    count: number;

    /**
     * Metres within which the two touch. Omission uses the compiler's site
     * tolerance.
     *
     * @minimum 0
     */
    within?: number;

    /** `surface` counts how far `a` stands off the surface of `b` alone. */
    on?: "surface";

    /** While they are counted. */
    during: IMotionFeatureCase.IBetween;
  }

  /**
   * A point goes round a number of times, seen along a direction: the turns of
   * the line from the middle of its own path to it, the ways in and out included,
   * rounded to a whole number.
   */
  export interface ICircles {
    /** A count of circles. */
    type: "circles";

    /** The point that goes round. */
    point: IMotionFeaturePoint;

    /** What it is seen from; the world when absent, such as the hips of a walker. */
    about?: IMotionFeaturePoint;

    /** The direction it is seen along, a unit vector of the world. */
    along: IAutoMovieVector3;

    /**
     * How many times, whichever way.
     *
     * @type uint
     */
    count: number;

    /** While they are counted. */
    during: IMotionFeatureCase.IBetween;
  }

  /**
   * A point goes out along a direction and comes back a number of times. It has
   * come back once it lies more than the least swing behind the farthest place it
   * reached, so a tremble does not count and a point that stays out does not.
   */
  export interface ISwings {
    /** A count of returns. */
    type: "swings";

    /** The point. */
    point: IMotionFeaturePoint;

    /** The direction it goes out in, a unit vector of the world. */
    along: IAutoMovieVector3;

    /**
     * How many times.
     *
     * @type uint
     */
    count: number;

    /**
     * Metres of the least swing. Omission uses the compiler's site tolerance.
     *
     * @exclusiveMinimum 0
     */
    least?: number;

    /** While they are counted. */
    during: IMotionFeatureCase.IBetween;
  }

  /**
   * A point turns back at each of these instants: it is higher or lower along a
   * direction than shortly before and after. A point that does not move fails.
   */
  export interface IExtreme {
    /** A turning place. */
    type: "extreme";

    /** The point. */
    point: IMotionFeaturePoint;

    /** The direction, a unit vector of the world. */
    along: IAutoMovieVector3;

    /** Whether it lies highest or lowest along the direction, or either. */
    which: "highest" | "lowest" | "either";

    /** The instants, at least one. */
    instants: readonly IMotionFeatureCase.Instant[];

    /**
     * Seconds the turn may come before or after its instant. Omission uses one
     * frame of 24 a second.
     *
     * @minimum 0
     */
    within?: number;
  }

  /**
   * One of these points comes to rest at each of these instants, and at no other
   * second of the span: every step falls on its beat, and there is no other step.
   */
  export interface ILands {
    /** A count of landings. */
    type: "lands";

    /** The points that come to rest, such as both balls of the feet. */
    points: readonly IMotionFeaturePoint[];

    /** The instants, at least one. */
    instants: readonly IMotionFeatureCase.Instant[];

    /** Seconds a landing may come before or after its instant. Omission uses one frame of 24 a second. */
    within?: number;

    /** The seconds that hold every landing. */
    during: IMotionFeatureCase.IBetween;
  }

  /**
   * Of the whole film, a point is fastest inside a span, so a stroke that
   * creeps while its wind-up or its recovery races fails. With `maximum` a slow
   * act is slow at its fastest.
   */
  export interface IFastest {
    /** The place of the greatest speed. */
    type: "fastest";

    /** The point. */
    point: IMotionFeaturePoint;

    /** The seconds that must hold its greatest speed. */
    during: IMotionFeatureCase.IBetween;

    /**
     * Metres per second the greatest speed may reach; any speed when absent.
     *
     * @exclusiveMinimum 0
     */
    maximum?: number;
  }

  /** Two points stand farthest apart inside a part of an interval. */
  export interface IWidest {
    /** The place of the greatest distance. */
    type: "widest";

    /** One point. */
    a: IMotionFeaturePoint;

    /** The other point. */
    b: IMotionFeaturePoint;

    /** The seconds the distance is read over. */
    during: IMotionFeatureCase.IBetween;

    /** The part of them that must hold its peak. */
    inside: IMotionFeatureCase.IBetween;
  }

  /** A point keeps its place in the frame of another: nothing slips between them. */
  export interface IStays {
    /** A thing held fast. */
    type: "stays";

    /** The point that stays. */
    point: IMotionFeaturePoint;

    /** What it stays on, which may itself move and turn. */
    on: IMotionFeaturePoint;

    /** The seconds. The place at the first of them is kept. */
    during: IMotionFeatureCase.IBetween;

    /**
     * Metres it may move. Omission uses one millimetre.
     *
     * @exclusiveMinimum 0
     */
    within?: number;
  }

  /**
   * All five digits of a hand lie on the shown shape of a thing and none
   * enters it. A case that shows no shape of the thing fails.
   */
  export interface IWraps {
    /** A closed hand. */
    type: "wraps";

    /** Whose hand; the first performer when absent. */
    subject?: string;

    /** The hand. */
    side: AutoMovieHumanSide;

    /** The thing. */
    prop: string;

    /** When it is judged. */
    during: IMotionFeatureCase.Span;
  }

  /**
   * Parts of a body go neither into the shown shape of a thing nor into the
   * body itself. A case that shows no shape of the thing fails.
   */
  export interface IClears {
    /** A free way. */
    type: "clears";

    /** Whose parts; the first performer when absent. */
    subject?: string;

    /** The parts, at least one. */
    bones: readonly AutoMovieHumanoidBone[];

    /** The thing. */
    prop: string;

    /** The seconds. */
    during: IMotionFeatureCase.IBetween;
  }

  /**
   * Repeats of one act differ by a measured amount: the root mean square distance
   * of their places from the mean place, or of their lengths from the mean length.
   * With `against` the range counts how many times as wide as these they scatter.
   */
  export interface IScatter extends IRange {
    /** A spread. */
    type: "scatter";

    /** What the repeats show, in one sentence, which names the verdict. */
    what: string;

    /** The repeats. */
    of: IRepeats;

    /** The repeats they are compared with; none when absent. */
    against?: IRepeats;
  }

  /** What is read of each repeat, at least two of them: a place in metres or a span in seconds. */
  export type IRepeats = IPlaces | ISpans;

  /** One place of each repeat. */
  export interface IPlaces {
    /** Places. */
    type: "places";

    /** The readings. A place is read from `on` along the axes of the world, or in the world when that is absent. */
    places: readonly { point: IMotionFeaturePoint; on?: IMotionFeaturePoint; at: IMotionFeatureCase.Instant }[];
  }

  /** One span of each repeat. */
  export interface ISpans {
    /** Spans. */
    type: "spans";

    /** The readings. */
    spans: readonly { from: IMotionFeatureCase.Instant; to: IMotionFeatureCase.Instant }[];
  }

  /** What carries the body once its last action ends. */
  export interface IEnd {
    /** The last base. */
    type: "end";

    /** Whose; the first performer when absent. */
    subject?: string;

    /** The base. */
    base: IAutoMovieMotionHumanBase.Kind;
  }

  /**
   * The compiler must refuse this case, because no body could do it. It is the
   * case's only promise.
   *
   * Do not use it for a service the compiler lacks. Such a case states its real
   * promise and fails until the service stands.
   */
  export interface IRefuse {
    /** A refusal. */
    type: "refuse";

    /** The axis the first finding names, such as `to`. */
    axis: string;

    /**
     * The value the first finding refuses, when the contract names it: the
     * author's own input, such as the affordance id a parameter gave. The axis
     * alone does not tell two refusals on one axis apart.
     */
    value?: unknown;
  }

  /** At least one bound. Both are inclusive unless the promise says otherwise. */
  export interface IRange {
    /** The least value; none when absent. */
    minimum?: number;

    /** The greatest value; none when absent. */
    maximum?: number;
  }

  /**
   * A range of metres, or of a length of a person's own body, so that one
   * promise asks the same of a child and of a giant: feet a shoulder's width
   * apart, a glove half an arm ahead.
   */
  export interface IBodyRange extends IRange {
    /** The range counts the sum of these lengths of the body; metres when absent. */
    per?: {
      /** The lengths, at least one, such as `upperArm` and `forearm`. */
      measures: readonly (keyof IAutoMovieBodyMeasure)[];

      /** Whose; the first performer when absent. */
      subject?: string;
    };
  }
}
