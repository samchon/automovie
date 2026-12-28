import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { ZERO } from "../../../internal/statement/ZERO";
import { OPEN } from "../../../internal/statement/OPEN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionWay } from "../../../primitives/act/IAutoMovieMotionWay";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { bounded } from "../../../internal/statement/bounded";
import { circled } from "./circled";
import { fingerBends } from "./fingerBends";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { ON_FACE } from "./ON_FACE";

type IPlace = AutoMovieMotionReach.IThrough.IPlace;

/** Acts of the hands of the person `a` on things, with the numbers that a case states and nothing that it leaves open. */
export namespace propAct {
  /** A thing that is taken from its place. */
  export interface ITakes {
    readonly id: string;
    readonly from: IAutoMovieInstantReference;
    readonly thing: string;

    /** The hand and the place on the thing, as `gripOf` gives them. Nobody leads here, so those of `barGrip` do as well. */
    readonly grip: IAutoMovieMotionJoin;

    /** What bears it until then, `null` where a further statement does. */
    readonly lies: IAutoMovieFrameReference | null;

    /** The site of the thing that lies there and faces the place. Its origin when absent, whose axes are then those of the place. */
    readonly base?: string;

    /** Seconds until the hand is there, and until it bears the thing. */
    readonly arrives: number;
    readonly loads?: number;

    /** The hand and the digits that close. The first three digits of the right hand when absent. */
    readonly closes?: Pick<graspOf.IHand, "side" | "digits" | "open" | "radius">;

    /** Until when it is held. `null`, to the end. */
    readonly holds?: AutoMovieMotionWhen | null;

    /** Where a frame of the thing goes then. */
    readonly carry?: IPlace | null;

    /** How long it is kept there. */
    readonly stays?: AutoMovieMotionWhen | null;

    /** Metres by which it comes straight off its place. */
    readonly clear?: number;
  }

  /** All digits close on a thing as thick as a bottle, a handle or a wrist. */
  export const WHOLE_HAND = { digits: ["Thumb", "Index", "Middle", "Ring", "Little"], open: "cupped" } as const satisfies ITakes["closes"];

  /** Take a thing off its place and bring it where it is used: `contact`, `lifts` and `end`. */
  export function takes({ id, from, thing, grip, lies, base, arrives, loads = 0.15, closes = {}, holds = null, carry = null, stays = 0, clear = 0.03 }: ITakes): IAutoMovieStagingGroup {
    return AutoMovieMotionHandling.pickUp({
      id, location: here(), from, grip, arrives, loads, holds, carry, stays, stance: UNSTATED,
      support: lies === null ? null : { a: lies, b: lain(thing, base), clear }, closes: graspOf({ on: thing, digits: ["Thumb", "Index", "Middle"], open: "pinched", ...closes }),
    });
  }

  /** A held thing that is put on a place. */
  export interface IPuts {
    readonly id: string;
    readonly from: IAutoMovieInstantReference;
    readonly thing: string;

    /** The place that bears it. */
    readonly on: IAutoMovieFrameReference;

    /** The site of the thing that lies there and faces the place. Its origin when absent, whose axes are then those of the place. */
    readonly base?: string;

    /** What it holds there. Everything when absent. */
    readonly hold?: IAutoMovieDirections;

    /** Seconds until it lies there, and until the hand lets go. */
    readonly arrives: number;
    readonly releases?: number;

    /** The hand that goes home, the right one when absent. `null`, it stays. */
    readonly returns?: goesHome.IHand | null;

    /** How long it stays there after the hand has let go. `null`, to the end. */
    readonly stays?: AutoMovieMotionWhen | null;

    /** Metres by which it comes straight onto its place. */
    readonly clear?: number;

    /** Frames that it passes on the way. */
    readonly through?: readonly IPlace[];
  }

  /** Put a thing on a place and let go: `contact`, `leaves` and `end`. The act that took it holds it until `leaves`. */
  export function puts({ id, from, thing, on, base, hold, arrives, releases = 0.2, returns = {}, stays = null, clear = 0.03, through = [] }: IPuts): IAutoMovieStagingGroup {
    const [first, ...others] = through;
    const down: AutoMovieMotionHandling.IPutDown = {
      id, location: here(), from, grip: null, place: { a: on, b: lain(thing, base), clear, ...(hold === undefined ? {} : { hold }) },
      arrives, releases, opens: null, returns: returns === null ? null : goesHome(returns), stays, stance: UNSTATED,
    };
    return first === undefined ? AutoMovieMotionHandling.putDown(down) : AutoMovieMotionHandling.putDownAperture({ ...down, through: [first, ...others] });
  }

  /** A frame that comes to another one. Its turns are open unless a hold states them. */
  export function comes(end: IAutoMovieFrameReference, target: IAutoMovieFrameReference, arrives: AutoMovieMotionWhen, hold?: IAutoMovieDirections): IPlace {
    return { end, target, arrives, stance: UNSTATED, ...(hold === undefined ? {} : { hold }) };
  }

  /** Frames are brought to their marks together and kept there: `brought` and `end`. */
  export function brings(id: string, from: IAutoMovieInstantReference, places: readonly [IPlace, ...IPlace[]], stays: AutoMovieMotionWhen): IAutoMovieStagingGroup {
    return AutoMovieMotionHandling.bring({ id, location: here(), from, brings: places, stays });
  }

  /** One frame is brought to its mark at `arrival` and kept there to the end of the staging. */
  export function keeps(id: string, from: IAutoMovieInstantReference, place: IPlace): IAutoMovieStagingGroup {
    return AutoMovieMotionReach.bring({ ...place, id, location: here(), from, stays: null, stance: UNSTATED });
  }

  /** Frames pass places one after another: `arrival0` and so on. */
  export function passes(id: string, from: IAutoMovieInstantReference, places: readonly [IPlace, ...IPlace[]]): IAutoMovieStagingGroup {
    return AutoMovieMotionReach.through({ id, location: here(), from, targets: places });
  }

  /** A frame, and the seconds since the one before. */
  export type IStop = readonly [target: IAutoMovieFrameReference, arrives: number];

  /** One frame passes others and has their axes there, unless a hold leaves some open: `arrival0` and so on. */
  export function leads(id: string, from: IAutoMovieInstantReference, end: IAutoMovieFrameReference, stops: readonly [IStop, ...IStop[]], hold: IAutoMovieDirections = SQUARE): IAutoMovieStagingGroup {
    const [first, ...others] = stops.map(([target, arrives]) => comes(end, target, arrives, hold));
    return passes(id, from, [first!, ...others]);
  }

  /** One frame goes round the same places as often as stated: `end`. */
  export interface IRounds {
    readonly id: string;
    readonly from: IAutoMovieInstantReference;
    readonly end: IAutoMovieFrameReference;

    /** Places and the share of a round at which the frame is there. The last one, at 1, is where a round begins. */
    readonly places: readonly [IRound, ...IRound[]];
    readonly count: number;

    /** Seconds of one round. */
    readonly seconds: number;

    /** What it holds there. All turns when absent. */
    readonly hold?: IAutoMovieDirections;
  }
  export type IRound = readonly [target: IAutoMovieFrameReference, share: number];

  /** Lead a frame round its places again and again. */
  export function rounds({ id, from, end, places, count, seconds, hold = SQUARE }: IRounds): IAutoMovieStagingGroup {
    const [first, ...others] = places.map(([target, share], index) => ({ end, target, share, hold, sets: index === 0 ? 1 : null }));
    return AutoMovieMotionReach.repeat({ id, location: here(), from, touches: [], period: { least: seconds, most: seconds }, count, places: [first!, ...others] });
  }

  /**
   * Places of a round on a circle in the level of a frame, metres from its middle, from its `+X` side on toward `+Z`.
   *
   * @param lies The target at a place of the circle, which has the axes of the frame.
   */
  export function circle(about: IAutoMovieFrameReference, radius: number, lies: (place: IAutoMovieFrameReference) => IAutoMovieFrameReference, parts: number = 8): readonly [IRound, ...IRound[]] {
    const [first, ...others] = Array.from({ length: parts }, (_, index): IRound => {
      const share: number = (index + 1) / parts;
      return [lies(circled(about, { x: radius }, "y", -360 * share)), share];
    });
    return [first!, ...others];
  }

  /** A hand goes back to where it hung at the begin: the act `<side> hand goes home`. */
  export function home(from: IAutoMovieInstantReference, side: AutoMovieBodySide = "right", arrives: number = 0.5): IAutoMovieStagingGroup {
    return passes(`${side} hand goes home`, from, [goesHome({ side, arrives })]);
  }

  /** The digits of a hand take a shape and keep it, with `null` to the end. */
  export function shapes(id: string, from: IAutoMovieInstantReference, side: AutoMovieBodySide, fingers: fingerBends.IFingers, arrives: AutoMovieMotionWhen, lasts: AutoMovieMotionWhen | null): IAutoMovieStagingGroup {
    const [first, ...others] = fingerBends(side, fingers);
    return AutoMovieMotionPosture.show({ id, location: here(), from, bends: [first!, ...others], arrives, lasts });
  }

  /** What is touched, seconds since the leave before, and for how long. */
  export type IPressed = readonly [on: IAutoMovieFrameReference, when: number, lasts: number];

  /** An end of the person touches places in turn and leaves them: `contact0`, `leave0` and so on. */
  export function presses(
    id: string, from: IAutoMovieInstantReference, end: string | IAutoMovieFrameReference, sites: readonly [IPressed, ...IPressed[]],
    { force = null, clear = 0.02, hold = nearly(40) }: { readonly force?: number | null; readonly clear?: number; readonly hold?: IAutoMovieDirections } = {},
  ): IAutoMovieStagingGroup {
    const [first, ...others] = sites.map(([on, when, lasts]) => ({ on, when, lasts }));
    return AutoMovieMotionContact.press({ id, location: here(), from, end: typeof end === "string" ? onPart("a", end) : end, sites: [first!, ...others], hold, force, clear });
  }

  /** An end of the person touches places at moments that are stated, each for as many seconds: `contact0`, `leave0` and so on. */
  export function pressesAt(
    id: string, from: IAutoMovieInstantReference, end: IAutoMovieFrameReference, sites: readonly [IPressedAt, ...IPressedAt[]], lasts: number,
    { clear, hold }: { readonly clear: number; readonly hold: IAutoMovieDirections },
  ): IAutoMovieStagingGroup {
    const [first, ...others] = sites.map((site) => ({ ...site, lasts }));
    return AutoMovieMotionContact.press({ id, location: here(), from, end, sites: [first!, ...others], hold, force: null, clear });
  }

  /** What is touched, and when. */
  export type IPressedAt = Pick<AutoMovieMotionContact.IPress.ISite, "on" | "when">;

  /** An end that moves a joint of a thing. */
  export interface IDrives {
    readonly id: string;
    readonly from: IAutoMovieInstantReference;

    /** The place on the thing and the end, as two frames that agree. */
    readonly join: IAutoMovieMotionJoin;

    /** The thing and its joint. */
    readonly joint: readonly [thing: string, of: string];

    /** Seconds until the end is there, and values with the seconds that each one takes. */
    readonly arrives?: number;
    readonly values: readonly [IReached, ...IReached[]];

    /** How to pass intermediate values. Absent, stop at each one. */
    readonly pace?: AutoMovieMotionContact.IDrive["pace"];

    /** How long the end stays after the last value. */
    readonly lasts: AutoMovieMotionWhen;
  }

  /** The place on the thing first, as `drives` takes it. */
  export function worked({ a, b, hold }: IAutoMovieMotionJoin): IAutoMovieMotionJoin {
    return { a: b, b: a, ...(hold === undefined ? {} : { hold }) };
  }

  /** What `a` belongs to is led by what `b` belongs to from a moment on, such as a thing that is worn from then on. `null`, to the end. */
  export function joins(id: string, from: IAutoMovieInstantReference, join: IAutoMovieMotionJoin, lasts: AutoMovieMotionWhen | null): IAutoMovieStagingGroup {
    return AutoMovieMotionContact.hold({ ...join, id, location: here(), from, lead: 0, lasts, stance: UNSTATED });
  }

  /**
   * A hand, or another end of the person, that comes to something and follows it until a moment, and then goes home. `null`, it stays to the end.
   *
   * @param join The place on the thing first and the hand second, because the second one follows, as `barGrip` and `worked` give them.
   * @param returns Seconds of the way home. `null`, a further statement says where it goes.
   */
  export function steadies(id: string, side: AutoMovieBodySide, from: IAutoMovieInstantReference, join: IAutoMovieMotionJoin, arrives: number, until: string | AutoMovieMotionWhen | null, returns: number | null = 0.5): readonly IAutoMovieStagingGroup[] {
    return [
      AutoMovieMotionContact.hold({ ...join, id, location: here(), from, arrives, lead: 1, lasts: typeof until === "string" ? at(until) : until, stance: UNSTATED }), ...(until === null || returns === null ? [] : [home(at(`${id}/end`), side, returns)]),
    ];
  }

  /** Degrees or metres, and seconds since the value before. */
  export type IWorked = readonly [value: number, seconds: number];

  /** The same with the moment itself where no seconds are known. */
  export type IReached = readonly [value: number, when: AutoMovieMotionWhen];

  /** Move a joint of a thing with an end that holds it: `contact`, `value0` and so on, `end`. */
  export function drives({ id, from, join, joint: [body, of], arrives, values, pace = { type: "eased" }, lasts }: IDrives): IAutoMovieStagingGroup {
    const [first, ...others] = values.map(([value, when]) => ({ value, when }));
    return AutoMovieMotionContact.drive({
      ...join, id, location: here(), from, coordinate: { body, of }, values: [first!, ...others], pace, lasts, stance: UNSTATED, ...(arrives === undefined ? {} : { arrives }),
    });
  }

  /** An end is drawn over a surface through points of it, metres in its axes, with the seconds since the point before. */
  export interface ISlides {
    readonly id: string;
    readonly from: IAutoMovieInstantReference;

    /** The surface and the end, whose outward normals oppose each other. */
    readonly on: IAutoMovieFrameReference;
    readonly end: IAutoMovieFrameReference;

    /** Seconds until they touch, and the points with the seconds since the one before. The first one is where they touch. */
    readonly arrives?: number;
    readonly points: readonly [IPoint, IPoint, ...IPoint[]];

    /** Degrees by which the end may tilt, 25 when absent, and turns of its own. */
    readonly tilt?: number;
    readonly attitude?: IAutoMovieMotionWay["attitude"];
  }

  /** Metres along `+X` and `+Z` of the surface, and seconds. */
  export type IPoint = readonly [x: number, z: number, when?: number];

  /** Draw an end over a surface: `contact` and `end`. */
  export function slides({ id, from, on, end, arrives, points, tilt = 25, attitude = { type: "free" } }: ISlides): IAutoMovieStagingGroup {
    const total: number = points.reduce((sum, [, , when = 0]) => sum + when, 0);
    const [first, second, ...others] = points.map(([x, z], index) => ({
      place: { x, y: 0, z }, at: at(`${id}/contact`, points.slice(0, index + 1).reduce((sum, [, , when = 0]) => sum + when, 0)),
      ...(index === 0 || index === points.length - 1 ? { velocity: ORIGIN } : {}),
    }));
    return AutoMovieMotionContact.slide({
      id, location: here(), from, a: on, b: facing(end), hold: { ...nearly(tilt), ...ON_FACE },
      way: { points: [first!, second!, ...others], attitude, pace: { type: "keyed" } }, lasts: total, stance: UNSTATED, ...(arrives === undefined ? {} : { arrives }),
    });
  }

  /** What the acts of handling turn to face a place. An origin has no normal, so its turn is undone. */
  function lain(thing: string, base: string | undefined): IAutoMovieFrameReference {
    return base === undefined ? facing(onPart(thing)) : onPart(thing, base);
  }

  /**
   * Its normal within some degrees, and any turn about it.
   *
   * The degrees are a freedom that the case gives the hand, so that the wrist finds an easy way, and no error that is let
   * pass. They are chosen by what is held: few for a cup or a pen, many for a palm that only leans on something.
   */
  export function nearly(degrees: number): IAutoMovieDirections {
    const tilt = bounded(degrees);
    return { turnX: tilt, turnY: OPEN, turnZ: tilt };
  }

  /** Every turn within some degrees, a freedom as in `nearly`. */
  export function within(degrees: number): IAutoMovieDirections {
    const turn = bounded(degrees);
    return { turnX: turn, turnY: turn, turnZ: turn };
  }

  /** Every turn open. */
  export const ANYHOW: IAutoMovieDirections = OPEN_TURNS;

  /** All turns as those of the target. */
  export const SQUARE: IAutoMovieDirections = { turnX: ZERO, turnY: ZERO, turnZ: ZERO };
}
