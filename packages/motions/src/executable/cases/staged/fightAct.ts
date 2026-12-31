import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieBodySet, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { fistRaised } from "../../../internal/fight/fistRaised";
import { strikingEnd } from "../../../internal/fight/strikingEnd";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionStriking } from "../../../templates/activity/striking/AutoMovieMotionStriking";
import type { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { bodySeen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { digitBends } from "./digitBends";
import { limbs } from "./limbs";

/** Blows and guards of persons. Directions are those of the world, in which the person `a` faces +Z and has the left at +X. */
export namespace fightAct {
  /** The knuckles of a fist. Their `+Y` runs the way the fist goes. */
  export function knuckles(side: AutoMovieBodySide, person: string = "a"): IAutoMovieFrameReference {
    return strikingEnd(person, side, "Knuckles");
  }

  /** The little finger's side of a fist. */
  export function bottomOf(side: AutoMovieBodySide, person: string = "a"): IAutoMovieFrameReference {
    return strikingEnd(person, side, "FistBottom");
  }

  /** The place of a part, with the axes of the world, whatever the attitude of the part is. */
  export function placeOf(part: IAutoMovieFrameReference): IAutoMovieFrameReference {
    return { type: "aimed", from: part, axis: AXES.up, toward: worldAt({ x: 0, y: 1000, z: 0 }), upright: { axis: AXES.ahead, toward: AXES.ahead } };
  }

  /** A blow. */
  export interface IBlow {
    /** `blow` when absent. */
    readonly id?: string;

    /** The person `a` when absent. */
    readonly person?: string;

    /** When it begins. */
    readonly from: IAutoMovieInstantReference;

    /** What meets, what is met, and which solids may do so. Both persons `a` and `b` when absent. */
    readonly end: IAutoMovieFrameReference;
    readonly on: IAutoMovieFrameReference;
    readonly striker?: IAutoMovieBodySet;
    readonly struck?: IAutoMovieBodySet;

    /** Where the end turns, counted from where it meets, in metres as `limbs.metres` counts them. */
    readonly back: IAutoMovieVector3;

    /** The direction in which it meets, and metres per second. `null`, nobody states the speed. */
    readonly along: IAutoMovieVector3;
    readonly speed: number | null;

    /** Until the turning point, from there to the contact and until it has run out. */
    readonly preparation: AutoMovieMotionWhen;
    readonly delivery: AutoMovieMotionWhen;
    readonly finish?: number;

    /** What holds the thing that strikes. */
    readonly grips?: readonly IAutoMovieMotionJoin[];

    /** Degrees by which the chest is turned to the left at the turning point and at the contact. */
    readonly chest?: readonly [back: number, contact: number];

    /** A joint that is bent by so many degrees at the contact. */
    readonly bent?: { readonly link: string; readonly value: number; readonly least: number; readonly most: number };

    /** Where ends go then. */
    readonly returns?: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** Metres within which the end comes to its target. `null`, it is stopped before. */
    readonly comes?: number | null;
  }

  /** Strike: `turn`, `contact`, `finish` and `end`. */
  export function blows({
    id = "blow", person = "a", from, end, on, striker = { bodies: ["a"] }, struck = { bodies: ["b"] }, back, along, speed, preparation, delivery, finish = 0.3, grips = [], chest, bent, returns = [], comes = 0.05,
  }: IBlow): readonly IAutoMovieStagingStatement[] {
    const [turn, contact] = [at(`${id}/turn`), at(`${id}/contact`)];
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(along);
    return [
      AutoMovieMotionStriking.blow({
        id, location: here(), from, end, target: placeOf(on), speed: speed === null ? null : { along: way, value: speed, tolerance: 0.1 * speed }, windup: { type: "place", turn: limbs.metres(back, person) }, between: { a: striker, b: struck }, law: { type: "solid" },
        preparation, delivery, finish, grips, holds: null, goes: null, raises: [], returns, bearings: [], balanced: [], root: null, named: [], free: bent === undefined ? [] : [bodyWish.bends(`${id} bends`, person, bent.link, { at: contact, from: turn }, bent.value)],
      }),
      ...(chest === undefined ? [] : [bodyWish.turns(`${id} chest winds`, person, "chest", { at: turn, from }, chest[0]), bodyWish.turns(`${id} chest comes`, person, "chest", { at: contact, from: turn }, chest[1])]),
      ...(bent === undefined ? [] : [bodySeen.bent(bent.link, `${id}/contact`, bent.least, bent.most)]),
      // It comes the way its name says, and touches.
      bodySeen.moved(end, `${id}/turn`, `${id}/contact`, { least: limbs.metre(0.03) }, way), ...(comes === null ? [] : [bodySeen.apart(end, on, `${id}/contact`, { most: comes })]),
    ];
  }

  /** Where the fist of a guard is, before the chest of its own person. */
  export function raised(side: AutoMovieBodySide, { person = "a" }: { readonly person?: string } = {}): AutoMovieMotionReach.IThrough.IPlace {
    return fistRaised(person, side, { arrives: 0.35, out: 0.05, ahead: 0.28 });
  }

  /** Raise fists before the jaw and keep them there: `arrival`. */
  export function guards({ person = "a", sides = SIDES, shape = "fist", arrives, lasts = {} }: IGuards): readonly IAutoMovieStagingStatement[] {
    return sides.map((side) => AutoMovieMotionStriking.guard({
      id: `${person} ${side} guard`, location: here(), from: BEGIN, goes: null, raises: [{ ...raised(side, { person }), arrives: "guard" }], arrives, lasts: lasts[side] ?? null, sways: [], looks: [], stance: UNSTATED,
    })).concat(SIDES.map((side) => AutoMovieMotionPosture.show({ id: `${person} ${side} hand`, location: here(), from: STAGE_START, bends: digitBends(person, side, shape), arrives: 0.4, lasts: null })));
  }
  export interface IGuards {
    readonly person?: string;

    /** The hands that are raised. Both when absent. */
    readonly sides?: readonly AutoMovieBodySide[];

    /** Shape of both hands. Fists when absent. */
    readonly shape?: keyof typeof FINGERS;
    readonly arrives: AutoMovieMotionWhen;

    /** Until when each hand stays. To the end when absent. */
    readonly lasts?: Partial<Readonly<Record<AutoMovieBodySide, AutoMovieMotionWhen>>>;
  }
}
