import { AutoMovieArchetypeBall } from "@automovie/archetypes";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionThrowing } from "../../../templates/activity/sport/AutoMovieMotionThrowing";
import type { FINGERS } from "../../../internal/whole-body/FINGERS";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { bodySeen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { digitBends } from "./digitBends";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { inclined } from "./inclined";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { metBy } from "./metBy";
import { partModel } from "./partModel";

/**
 * Balls that a person throws and catches. All places are those of whoever acts, as `bodyWish`
 * counts them, and all metres and seconds are stated by the case.
 */
export namespace ballAct {
  /** Balls that the cases use. */
  export type IKind = keyof typeof RADIUS;

  /** Metres from the middle of a ball to its skin, inside what its rule allows. */
  export const RADIUS = { basketball: 0.121, volleyball: 0.105, football: 0.11, handball: 0.094, tennis: 0.0335, baseball: 0.0368, golf: 0.0213, squash: 0.02, tableTennis: 0.02, padel: 0.0328 } as const satisfies Partial<Record<AutoMovieArchetypeBall.Kind, number>>;

  /** The ball stays on the ground where it meets it. */
  export const LANDS: IAutoMovieStagingStatement = metBy(["ball"], ["ground"], { type: "solid" });

  /** A ball without a place of its own. What holds it places it. */
  export function ball(kind: IKind, id: string = "ball"): IPlacedModel {
    return inHand.placed(flying(kind, ORIGIN, undefined, id));
  }

  /** A ball whose middle is at a place of the world, and the speed that it has there. */
  export function flying(kind: IKind, { x, y, z }: IAutoMovieVector3, linear?: IAutoMovieVector3, id: string = "ball"): IPlacedModel {
    const { body, ...placed } = placeModel({
      declaration: partModel(id, AutoMovieArchetypeBall.part({ kind })), at: { x, y: y - RADIUS[kind], z },
    });
    const { start } = body;
    return { ...placed, body: start === undefined || linear === undefined ? body : { ...body, start: { ...start, velocity: { linear } } } };
  }

  /** A ball in the air from the first second on, whose middle is at a place of the world with a speed after so many seconds. */
  export function coming(kind: IKind, { x, y, z }: IAutoMovieVector3, speed: IAutoMovieVector3, seconds: number): IPlacedModel {
    const falls: number = STAGE_GRAVITY * seconds;
    return flying(kind, { x: x - speed.x * seconds, y: y - speed.y * seconds - (falls * seconds) / 2, z: z - speed.z * seconds }, { ...speed, y: speed.y + falls });
  }

  /** A hand on a ball. */
  export interface IHand {
    readonly side: AutoMovieBodySide;

    /** Direction from the middle of the ball to the palm. */
    readonly lies: IAutoMovieVector3;

    /** Shape of the digits while it holds. Round a ball of 0.2 m when absent. */
    readonly shape?: keyof typeof FINGERS;
  }

  /** The palm on the skin of a ball that stands as its thrower does. The fingers may point anywhere along it. */
  export function grip({ side, lies }: IHand, { ball: thing = "ball", person = "a", radius }: { readonly ball?: string; readonly person?: string; readonly radius: number }): IAutoMovieMotionJoin {
    return { a: shifted(onPart(thing, "grip"), undefined, bodyWish.turnTo(lies)), b: facing(shifted(onPart(person, `${side}Palm`), { y: radius })), hold: LIES };
  }

  /** A ball that is thrown. */
  export interface IThrow {
    /** `throw` when absent. */
    readonly id?: string;

    /** The person `a` when absent. */
    readonly person?: string;

    /** When it begins. A third of a second after the begin of the staging when absent. */
    readonly from?: IAutoMovieInstantReference;
    readonly kind: IKind;

    /** Its id. `ball` when absent. */
    readonly ball?: string;

    /** What throws it. */
    readonly hands: readonly [IHand, ...IHand[]];

    /** Whether a statement of the case holds the ball until `release`. */
    readonly held?: boolean;

    /** Hands that let go before, and when they do, counted from the turning point. */
    readonly guides?: readonly (IHand & { readonly lets: AutoMovieMotionWhen })[];

    /** Where the middle of the ball is at the release, and from where it is brought there, measured from that place. */
    readonly release: IAutoMovieVector3;
    readonly back: IAutoMovieVector3;

    /** The speed with which it leaves, in the axes of whoever throws, or the place it reaches and the seconds until then. */
    readonly leaves: { readonly speed: IAutoMovieVector3 } | { readonly target: IAutoMovieFrameOffset; readonly arrives: number };

    /** Seconds until the turning point and from there to the release, or moments of a course. */
    readonly preparation: AutoMovieMotionWhen;
    readonly delivery: AutoMovieMotionWhen;
    readonly finish?: number;

    /** Degrees by which the chest is turned to the left at the turning point and at the release. */
    readonly chest?: readonly [back: number, release: number];

    /** How many metres ahead of the begin the hands hang again at the end. 0 when absent. `null`, they stay where they are. */
    readonly returns?: number | null;
  }

  /** Throw a ball and open the hands: `turn`, `release`, `finish`, `end`, and `arrival` where it reaches a place. */
  export function throws({
    id = "throw", person = "a", from = BEGIN, kind, ball: thing = "ball", hands, held = false, guides = [], release, back, leaves, preparation, delivery, finish = 0.35, chest, returns = 0,
  }: IThrow): readonly IAutoMovieStagingStatement[] {
    const place = { ball: thing, person, radius: RADIUS[kind] };
    const [first, ...others] = [...hands, ...guides].flatMap(({ side }) => digitBends(person, side, "eased"));
    const [begin, turn, gone] = [from, at(`${id}/turn`), at(`${id}/release`)];
    return [
      AutoMovieMotionThrowing.throwObject({
        id, location: here(), from, thrown: onPart(thing, "grip"), grips: held ? [] : hands.map((hand) => grip(hand, place)), windup: { type: "place", release: bodyWish.spot(person, release), turn: limbs.metres(back, person) },
        leaves: "speed" in leaves
          ? { type: "speed", in: bodyWish.spot(person, release), velocity: { linear: leaves.speed }, speedTolerance: 0.3 }
          : { type: "place", target: leaves.target, arrives: leaves.arrives },
        preparation, delivery, finish, bearings: [], balanced: [], root: null, named: [], free: [], goes: null, guides: guides.map(({ lets, ...hand }) => ({ ...grip(hand, place), lets })),
        opens: { bends: [first!, ...others], arrives: 0.12 }, returns: returns === null ? [] : [...hands, ...guides].map(({ side }) => hangs(person, side, returns)),
      }),
      // The ball stands as the thrower does when it leaves, so the palms lie behind it as stated.
      bodyWish.wish(`${id} ball is level`, onPart(thing, "grip"), bodyWish.spot(person, release), { at: gone, from: turn }, LEVEL),
      ...(held ? [] : [...hands, ...guides].map((hand) => shaped(`${id} ${hand.side} hand holds`, person, hand, gone))),
      ...(chest === undefined ? [] : [
        bodyWish.turns(`${id} chest winds`, person, "chest", { at: turn, from: begin }, chest[0]), bodyWish.turns(`${id} chest comes`, person, "chest", { at: gone, from: turn }, chest[1]),
      ]),
      // The ball is on the palms until it leaves them, and then it goes its own way.
      ...hands.flatMap(({ side }) => [
        bodySeen.apart(onPart(thing, "grip"), onPart(person, `${side}Palm`), `${id}/turn`, { most: RADIUS[kind] + 0.02 }), bodySeen.apart(onPart(thing, "grip"), onPart(person, `${side}Palm`), `${id}/finish`, { least: RADIUS[kind] + 0.1 }),
      ]),
    ];
  }

  /** A ball that is caught. */
  export interface ICatch {
    /** `catch` when absent. */
    readonly id?: string;

    /** The person `b` when absent. */
    readonly person?: string;
    readonly from: IAutoMovieInstantReference;
    readonly kind: IKind;
    readonly ball?: string;
    readonly hands: readonly [IHand, ...IHand[]];

    /** When the ball is met. */
    readonly arrives: AutoMovieMotionWhen;

    /** Where the middle of the ball is drawn, and the seconds until then. */
    readonly gives: IAutoMovieVector3;
    readonly yields?: number;

    /** How long it is held. To the end when absent. */
    readonly lasts?: AutoMovieMotionWhen | null;
  }

  /** Meet a ball where it flies, close on it and give way: `contact`, `closed` and `end`. */
  export function catches({ id = "catch", person = "b", from, kind, ball: thing = "ball", hands, arrives, gives, yields = 0.35, lasts = null }: ICatch): readonly IAutoMovieStagingStatement[] {
    const contact = at(`${id}/contact`);
    const middle = onPart(thing, "grip");
    const [first, ...others] = hands.map(({ side, shape = "cupped" }) => ({
      // The ball flies as it was thrown, so the hand keeps the attitude to it with which it met it.
      grip: { a: shifted(onPart(person, `${side}Palm`), { y: RADIUS[kind] }), b: middle, hold: { ...MIDDLE, ...turnsOf(contact) } }, closes: graspOf({ person, side, on: thing, open: shape === "rounded" ? "rounded" : "cupped" }),
    }));
    return [
      AutoMovieMotionThrowing.catchObject({
        id, location: here(), from, goes: null, holds: [first!, ...others], arrives, loads: 0.12, lasts, stance: UNSTATED,
        gives: { end: middle, target: bodyWish.spot(person, gives), arrives: yields, stance: UNSTATED },
      }),
      ...hands.map(({ side, lies: { x, y, z } }) => bodyWish.looks(`${id} ${side} palm looks at the ball`, person, `${side}Palm`, { at: contact, from }, { x: -x, y: -y, z: -z })),
      ...hands.flatMap(({ side }) => ["contact", "end"].map((when) => bodySeen.apart(middle, onPart(person, `${side}Palm`), `${id}/${when}`, { most: RADIUS[kind] + 0.02 }))),
    ];
  }

  /** Both palms at the sides of a ball, a little on its far side, as they take it. */
  export const BOTH: readonly [IHand, IHand] = [{ side: "left", lies: { x: 1, y: -0.1, z: -0.5 } }, { side: "right", lies: { x: -1, y: -0.1, z: -0.5 } }];

  /** Both palms behind a ball that they push away. */
  export const PUSHES: readonly [IHand, IHand] = [{ side: "left", lies: { x: 0.9, y: 0, z: -0.7 } }, { side: "right", lies: { x: -0.9, y: 0, z: -0.7 } }];

  /** A speed ahead that rises by so many degrees. */
  export function aimedUp(speed: number, degrees: number): IAutoMovieVector3 {
    const { y, z } = inclined(AXES.ahead, AXES.up, degrees);
    return { x: 0, y: speed * y, z: speed * z };
  }

  /** The ball leaves a throw as many degrees over the level as asked: the moment `<id> soon` a twentieth of a second later. */
  export function rises(id: string, degrees: number): readonly IAutoMovieStagingStatement[] {
    const middle = onPart("ball", "grip");
    const moment = `${id} soon`;
    const [fast, falls] = [AutoMovieGeometryMath.tan((degrees * Math.PI) / 180), 0.02];
    return [
      { ...after(moment, at(`${id}/release`), 0.05), location: here() }, bodySeen.moved(middle, `${id}/release`, moment, { least: 0.1 }, AXES.ahead),
      bodySeen.moved(middle, `${id}/release`, moment, { least: 0.1 * fast - falls }, AXES.up),
    ];
  }

  /** A palm hangs beside the hips again, where the person now is. */
  export function hangs(person: string, side: AutoMovieBodySide, ahead: number, arrives: number = 0.6): AutoMovieMotionReach.IThrough.IPlace {
    return ahead === 0 ? goesHome({ person, side, arrives })
      : { end: onPart(person, `${side}Palm`), target: bodyWish.spot(person, { x: 0.24 * outOf(side), y: 0.82, z: ahead + 0.05 }), arrives, stance: UNSTATED };
  }

  /** The digits of a hand round a ball until it leaves. The throw opens them. */
  function shaped(id: string, person: string, { side, shape = "rounded" }: IHand, lasts: IAutoMovieInstantReference): IAutoMovieStagingStatement {
    return AutoMovieMotionPosture.show({ id, location: here(), from: STAGE_START, bends: digitBends(person, side, shape), arrives: 0.2, lasts });
  }

  function turnsOf(moment: IAutoMovieInstantReference): Pick<IAutoMovieDirections, "turnX" | "turnY" | "turnZ"> {
    const { turnX, turnY, turnZ } = keptFrom(moment);
    return { turnX, turnY, turnZ };
  }
}

const MIDDLE: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO };
const LIES: IAutoMovieDirections = { ...MIDDLE, turnX: bounded(10), turnY: OPEN, turnZ: bounded(10) };
const LEVEL: IAutoMovieDirections = { turnX: bounded(10), turnY: bounded(10), turnZ: bounded(10) };
