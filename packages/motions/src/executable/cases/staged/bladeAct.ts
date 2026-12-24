import { AutoMovieArchetypeClub, AutoMovieArchetypeSword } from "@automovie/archetypes";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieQuaternion, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionStriking } from "../../../templates/activity/striking/AutoMovieMotionStriking";
import { outOf } from "../../../internal/whole-body/outOf";
import { ballAct } from "./ballAct";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { digitBends } from "./digitBends";
import { fightAct } from "./fightAct";
import { hitAct } from "./hitAct";
import { inHand } from "./inHand";
import { propAct } from "./propAct";

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const LEVEL = { blade: AHEAD, edge: { x: 0, y: -1, z: 0 } } as const;

/** Swords, knives and clubs in one hand: guards, cuts and thrusts. Places and directions are those of the person who holds the thing, as `bodyWish` counts them. */
export namespace bladeAct {
  /** The things. */
  export type IKind = keyof typeof REACH;

  /** Metres from the middle of the grip to what cuts and to the end. */
  export const REACH = { sword: { cuts: 0.45, ends: 0.84 }, knife: { cuts: 0.15, ends: 0.235 }, club: { cuts: 0.3, ends: 0.4 } } as const;

  /** The site of each thing that cuts or strikes. */
  export const CUTS = { sword: "edge", knife: "edge", club: "face" } as const;

  /** A thing without a place of its own. The hand places it. */
  export function thing(kind: IKind, id: string = kind): IPlacedModel {
    const location = here();
    return inHand.placed(placeModel({
      declaration: kind === "sword" ? AutoMovieArchetypeSword.create({ location, id, kind: "armingSword" }, 1)
        : kind === "knife" ? AutoMovieArchetypeSword.create({ location, id, kind: "knife", bladeLength: 0.178, bladeWidth: 0.028, hiltLength: 0.12, balance: 0.02, mass: 0.28 }, 1)
          : AutoMovieArchetypeClub.create({ location, id, kind: "baton", mass: 0.55 }, 1),
      at: { x: 0, y: 0, z: 0 },
    }));
  }

  /** A hand holds it from the first second to the last one. */
  export function held({ thing: id, side = "right", person = "a", handle = "grip" }: IHeld): readonly IAutoMovieStagingStatement[] {
    return [
      inHand.round(side, id, handle, RADIUS, { person, turn: side === "left" ? 180 : 0 }),
      AutoMovieMotionPosture.show({ id: `${person} ${side} hand holds`, location: here(), from: STAGE_START, bends: digitBends(person, side, "gripped"), arrives: 0.2, lasts: null }),
    ];
  }
  export interface IHeld {
    readonly thing: string;

    /** The right hand when absent. */
    readonly side?: AutoMovieHumanSide;

    /** The person `a` when absent. */
    readonly person?: string;

    /** The grip when absent. `reverseGrip`, the blade comes out below the little finger. */
    readonly handle?: "grip" | "reverseGrip";
  }

  /** How a thing stands: where its blade points, and where its edge looks as near as the blade allows. */
  export interface IStands {
    readonly blade: IAutoMovieVector3;
    readonly edge: IAutoMovieVector3;
  }

  /** The attitude of the grip. In a reverse grip its `+X` runs away from the blade. */
  export function turned({ blade, edge }: IStands, reverse: boolean = false): IAutoMovieQuaternion {
    const { addScaled, dot, normalize, scale } = AutoMovieGeometryVector3;
    const along: IAutoMovieVector3 = normalize(blade);
    return hitAct.gripTurn(normalize(addScaled(edge, along, -dot(along, edge))), reverse ? scale(along, -1) : along);
  }

  /** A guard that is taken and kept. */
  export interface IGuard extends IStands {
    /** `guard` when absent. */
    readonly id?: string;
    readonly person?: string;
    readonly thing?: string;

    /** Where the middle of the grip is. */
    readonly grip: IAutoMovieVector3;

    /** A third of a second after the begin of the staging when absent. */
    readonly from?: IAutoMovieInstantReference;
    readonly arrives?: AutoMovieMotionWhen;

    /** To the end when absent. */
    readonly lasts?: AutoMovieMotionWhen | null;
  }

  /** Take a guard and keep it: `arrival` and `end`. The blade stands as stated from the one to the other. */
  export function guards({ id = "guard", person = "a", thing: name = "sword", grip, from = at(STAGE_START.id, 0.3), arrives = 0.7, lasts = null, ...stands }: IGuard): readonly IAutoMovieStagingStatement[] {
    return [
      AutoMovieMotionStriking.guard({
        id, location: here(), from, goes: null, arrives, lasts, sways: [], looks: [], stance: UNSTATED,
        raises: [{ end: onPart(name, "grip"), target: bodyWish.spot(person, grip, turned(stands)), hold: propAct.nearly(6), arrives, stance: UNSTATED }],
      }),
      seen.apart(onPart(name, "grip"), bodyWish.spot(person, grip), `${id}/arrival`, { most: 0.03 }),
    ];
  }

  /** A cut or a thrust. */
  export interface IBlow extends Pick<fightAct.IBlow, "id" | "person" | "from" | "speed" | "chest" | "comes" | "finish"> {
    readonly kind: IKind;

    /** Its id, where it is not its kind. */
    readonly thing?: string;
    readonly side?: AutoMovieHumanSide;
    readonly reverse?: boolean;

    /** The site that meets, and where. */
    readonly site: string;
    readonly on: IAutoMovieFrameReference;

    /** What may be met. The ground when absent. */
    readonly struck?: string;

    /** Where that site turns, counted from there, and the way it comes. */
    readonly back: IAutoMovieVector3;
    readonly along: IAutoMovieVector3;

    /** How the thing stands at the turning point, at the contact and when it has run out. */
    readonly stands: hitAct.IThrice<IStands>;
    readonly preparation?: AutoMovieMotionWhen;
    readonly delivery?: AutoMovieMotionWhen;

    /** Metres ahead of the begin at which the hand hangs again. `null`, it stays where it is. 0 when absent. */
    readonly returns?: number | null;
  }

  /** Strike with it: `turn`, `contact`, `finish` and `end`. */
  export function strikes({ id = "blow", person = "a", kind, thing: name = kind, side = "right", reverse = false, site, struck = "ground", stands, preparation = 0.45, delivery = 0.2, returns = 0, ...blow }: IBlow): readonly IAutoMovieStagingStatement[] {
    const grip = onPart(name, reverse ? "reverseGrip" : "grip");
    const [turn, contact, over] = [at(`${id}/turn`), at(`${id}/contact`), at(`${id}/finish`)];
    const moments = [{ at: turn, from: blow.from }, { at: contact, from: turn }, { at: over, from: contact }] as const;
    return [
      ...fightAct.blows({ ...blow, id, person, end: onPart(name, site), striker: { bodies: [name] }, struck: { bodies: [struck] }, preparation, delivery, returns: returns === null ? [] : [ballAct.hangs(person, side, returns)] }),
      ...stands.map((stood, index) => bodyWish.wish(`${id} stands ${["back", "at the contact", "through"][index]!}`, grip, bodyWish.spot(person, { x: 0, y: 1, z: 0 }, turned(stood, reverse)), moments[index]!, propAct.nearly(12))),
    ];
  }

  /**
   * How a cut comes from one side, all counted for the hand that holds the blade.
   *
   * @param from Unit direction from which it comes: to the left of the person and up.
   * @param mark Where it meets.
   */
  export function line(kind: IKind, from: { readonly x: number; readonly y: number }, mark: IAutoMovieVector3, side: AutoMovieHumanSide = "right"): Pick<IBlow, "back" | "along" | "stands" | "chest"> {
    const { cuts } = REACH[kind];
    const own: number = outOf(side);
    const grip: IAutoMovieVector3 = { x: 0.2 * own + 0.12 * from.x, y: 1.28 + 0.3 * from.y, z: 0.3 };
    // The blade is swung back to the side from which it comes, and arrives pointing ahead.
    const source: IAutoMovieVector3 = { x: from.x, y: from.y, z: 0 };
    const toward: IAutoMovieVector3 = { x: -from.x, y: -from.y, z: 0 };
    return {
      back: { x: grip.x + cuts * from.x - mark.x, y: grip.y + cuts * from.y - mark.y, z: grip.z - mark.z }, along: { ...toward, z: 0.25 },
      stands: [{ blade: source, edge: AHEAD }, { blade: AHEAD, edge: toward }, { blade: { ...toward, z: 1 }, edge: toward }], chest: [30 * from.x, -12 * from.x],
    };
  }

  /** How a thrust comes straight ahead with the edge down. */
  export const AHEADS: hitAct.IThrice<IStands> = [LEVEL, LEVEL, LEVEL];
}

/** Metres from the middle line of each grip to the palm. */
const RADIUS: number = 0.014;
