import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieBodySet, IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieQuaternion, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { shifted } from "../../../internal/statement/shifted";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionSport } from "../../../templates/activity/sport/AutoMovieMotionSport";
import { BEGIN } from "./BEGIN";
import { bodySeen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { limbs } from "./limbs";
import { propAct } from "./propAct";

/**
 * Things that a person hits so that they fly, with a held tool or with a part of the body. Places
 * and directions are those of whoever hits, as `bodyWish` counts them.
 */
export namespace hitAct {
  /** What is hit. */
  export interface IStruck {
    readonly body: string;

    /** Its middle, whose `+Y` runs the way it shall go. */
    readonly frame: IAutoMovieFrameReference;

    /** Metres from there to where it is met. */
    readonly radius: number;
  }

  /** One value at the turning point, at the contact and when the blow has run out. */
  export type IThrice<T> = readonly [back: T, contact: T, finish: T];

  /** A hit. */
  export interface IHit {
    /** `hit` when absent. */
    readonly id?: string;

    /** The person `a` when absent. */
    readonly person?: string;

    /** When it begins. A third of a second after the begin of the staging when absent. */
    readonly from?: IAutoMovieInstantReference;

    /** What meets the thing, and which solids may do so. */
    readonly end: IAutoMovieFrameReference;
    readonly striker: IAutoMovieBodySet;
    readonly struck: IStruck;

    /** Where the middle of the thing is then, and the unit direction in which it goes. */
    readonly meets: bodyWish.IPlace;
    readonly toward: IAutoMovieVector3;

    /** Unit direction from what meets the thing to its middle. The way it goes when absent. */
    readonly normal?: IAutoMovieVector3;

    /** Whether the thing waits at that place, in the air as on the ground, so that the case shows the blow alone. It does when absent. */
    readonly waits?: boolean;

    /** Where the end turns, and where it is when the blow has run out. `null`, nobody states the second. */
    readonly back: IAutoMovieVector3;
    readonly through: IAutoMovieVector3 | null;

    /** How a part, such as the grip of a racket, stands at the three moments. */
    readonly stands?: { readonly part: IAutoMovieFrameReference; readonly turns: IThrice<IAutoMovieQuaternion> };

    /** Degrees by which the chest is turned to the left at the three moments. */
    readonly chest?: IThrice<number>;

    /** Metres per second with which it leaves, or the place it reaches and the seconds until then. */
    readonly leaves: number | { readonly target: IAutoMovieFrameOffset; readonly arrives: number };

    /** Seconds until the turning point, from there to the contact and until the blow has run out, or moments of a course. */
    readonly preparation: AutoMovieMotionWhen;
    readonly delivery: AutoMovieMotionWhen;
    readonly finish?: number;

    /** What holds the tool beside what the case states. */
    readonly grips?: readonly IAutoMovieMotionJoin[];

    /** Where ends go then. */
    readonly returns?: readonly AutoMovieMotionReach.IThrough.IPlace[];
  }

  /** Hit a thing: `turn`, `contact`, `finish`, `end`, and `arrival` where it reaches a place. */
  export function hits({
    id = "hit", person = "a", from = BEGIN, end, striker, struck, meets, toward, normal = toward, waits = true, back, through, stands, chest, leaves, preparation, delivery, finish = 0.35, grips = [], returns = [],
  }: IHit): readonly IAutoMovieStagingStatement[] {
    const { scale, subtract } = AutoMovieGeometryVector3;
    // The thing is as big for everybody.
    const outside: IAutoMovieVector3 = scale(normal, -struck.radius);
    const [turn, contact, over] = [at(`${id}/turn`), at(`${id}/contact`), at(`${id}/finish`)];
    const moments = [{ at: turn, from }, { at: contact, from: turn }, { at: over, from: contact }] as const;
    const soon = `${id} soon`;
    return [
      ...(waits ? [AutoMovieMotionContact.hold({ id: `${struck.body} waits`, location: here(), from: STAGE_START, a: bodyWish.aimed(person, meets, toward), b: struck.frame, lasts: contact, stance: UNSTATED }), bodySeen.moved(struck.frame, STAGE_START.id, `${id}/contact`, { most: 0.01 })] : []),
      AutoMovieMotionSport.implementHit({
        // Where the end goes on to gives it its speed.
        id, location: here(), from, end, target: shifted(bodyWish.spot(person, meets), outside), speed: null, windup: { type: "place", turn: limbs.metres(subtract(subtract(back, meets), outside), person) }, between: { a: striker, b: { bodies: [struck.body] } }, law: { type: "solid" },
        struck: struck.frame, leaves: typeof leaves === "number" ? { type: "speed", in: bodyWish.spot(person, meets), velocity: { linear: scale(toward, leaves) }, speedTolerance: 0.05 * leaves + 0.1 } : { type: "place", ...leaves },
        preparation, delivery, finish, grips, holds: null, goes: null, raises: [], returns, bearings: [], balanced: [], root: null, named: [], free: [],
      }),
      ...(through === null ? [] : [bodyWish.wish(`${id} goes through`, end, bodyWish.spot(person, through), moments[2], PLACE)]),
      ...(stands === undefined ? [] : stands.turns.map((rotation, index) => bodyWish.wish(`${id} stands ${WHEN[index]!}`, stands.part, bodyWish.spot(person, meets, rotation), moments[index]!, NEARLY))),
      ...(chest === undefined ? [] : chest.map((degrees, index) => bodyWish.turns(`${id} chest ${WHEN[index]!}`, person, "chest", moments[index]!, degrees))),
      // It touches at the contact, and goes its way after it.
      bodySeen.apart(end, struck.frame, `${id}/contact`, { least: struck.radius - 0.02, most: struck.radius + 0.02 }), { ...after(soon, contact, 0.1), location: here() },
      ...(typeof leaves === "number" ? [bodySeen.moved(struck.frame, `${id}/contact`, soon, { least: 0.08 * leaves - 0.05, most: 0.11 * leaves + 0.06 })] : []),
    ];
  }

  /**
   * How the grip of a racket, a bat or a club stands when its face looks along one direction and its
   * head lies along another one. The grip is taken from behind the face, and its `+X` runs to the head.
   */
  export function gripTurn(face: IAutoMovieVector3, head: IAutoMovieVector3): IAutoMovieQuaternion {
    return bodyWish.turnTo(AutoMovieGeometryVector3.scale(face, -1), AutoMovieGeometryVector3.cross(face, head));
  }
}

const WHEN = ["back", "at the contact", "through"] as const;
const PLACE: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO };
const NEARLY: IAutoMovieDirections = propAct.within(12);
