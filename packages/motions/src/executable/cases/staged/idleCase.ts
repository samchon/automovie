import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { footing } from "./footing";
import type { handCase } from "./handCase";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import type { sized } from "../../../internal/whole-body/sized";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";
import { bounded } from "../../../internal/statement/bounded";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPose = Omit<setCase.IPosition, "name" | "arrives">;
type IHands = Pick<setCase.IPosition, "hands" | "meets">;

/**
 * The person `a` passes the time in an attitude and leaves it again: the act `set`, whose moments
 * are `settled`, those of the moves in between, `kept` and `home`.
 */
export function idleCase(name: string, idle: idleCase.IIdle): IStagedCase {
  return setCase(name, idleCase.setOf(idle));
}
export namespace idleCase {
  /** An attitude, and what stirs in it. */
  export interface IIdle extends Pick<setCase.ISet, "beside" | "also"> {
    /** Seconds until it is taken, until it has been left again, and of both with what lies between. */
    readonly settles?: number;
    readonly leaves?: number;
    readonly lasts?: number;

    /** Where the hips, the chest and the hands are, counted from the begin. As at the begin when absent. */
    readonly pose?: Partial<IPose>;

    /** Positions between, which differ from the pose by what they state. */
    readonly moves?: readonly IMove[];

    /** Joints and weights of the face. */
    readonly plays?: readonly IPlay[];

    /** Feet that go elsewhere. Both stay when absent. */
    readonly legs?: ILegs;

    /** What bears the body beside the feet. */
    readonly bears?: readonly IContact[];

    /** When the weight is over what bears it. All the time when absent. */
    readonly balanced?: setCase.ISet["balanced"];
  }

  /** A position on the way. */
  export interface IMove extends Partial<IPose>, Pick<setCase.IPosition, "name" | "arrives"> {}

  /** What shows in the attitude, and the rows between that depart from it. */
  export interface IPlay {
    readonly id: string;
    readonly rest: playRows.IShown;
    readonly stirs?: readonly playRows.IRow[];
  }

  /** Feet that leave the ground for the attitude and come back after it. */
  export interface ILegs {
    readonly sides: readonly AutoMovieBodySide[];

    /** Where they pass, on both ways. */
    readonly through: readonly IAutoMovieMotionPlacing[];

    /** What they are on from `settled` until `kept`. */
    readonly on: readonly IContact[];
  }

  /** The span of the attitude. */
  export const KEPT = { from: "settled", to: "kept", sets: null } as const satisfies Pick<IContact, "from" | "to" | "sets">;

  /** The positions, contacts and acts, for a person who stands or sits at the begin. */
  export function setOf({ settles = 0.5, leaves = 0.5, lasts = 6, pose = {}, moves = [], plays = [], legs, bears = [], balanced = ALWAYS, beside, also = [] }: IIdle): setCase.ISet {
    const rests: IPose = { hips: {}, arms: HANGING, ...pose };
    const upright: IPose = { hips: {}, arms: HANGING };
    const between: number = lasts - settles - leaves;
    const kept: number = between - moves.reduce((sum, { arrives }) => sum + arrives, 0);
    const share: number = legs === undefined ? 1 : 0.5;
    const passing = (name: string, body: IPose, seconds: number): readonly setCase.IPosition[] => legs === undefined ? [] : [{ ...body, name, arrives: seconds / 2, feet: legs.through }];
    return {
      ...(beside === undefined ? {} : { beside }), balanced,
      positions: [
        ...passing("goes there", rests, settles), { ...rests, name: "settled", arrives: settles * share }, ...moves.map((move): setCase.IPosition => ({ ...rests, ...move })),
        { ...rests, name: "kept", arrives: kept }, ...passing("goes back", upright, leaves), { ...upright, name: "home", arrives: leaves * share },
      ],
      contacts: [
        ...SIDES.flatMap((side) => FOOT_PARTS.flatMap((part): readonly IContact[] => legs?.sides.includes(side) !== true ? [footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null })] : [
          footing(`${side}${part}`, {}, { from: "begin", to: "still", sets: null }), footing(`${side}${part}`, {}, { from: "home", to: null, sets: null }),
        ])),
        ...(legs?.on ?? []), ...bears,
      ],
      also: [...plays.map((play) => played(play, { settles, between, leaves })), ...also],
    };
  }

  /** The act of a play over the seconds of an attitude. */
  export function played({ id, rest, stirs = [] }: IPlay, { settles, between, leaves }: Readonly<Record<"settles" | "between" | "leaves", number>>): IAutoMovieStagingGroup {
    const stirred: number = stirs.reduce((sum, [seconds]) => sum + seconds, 0);
    return playRows(id, setCase.BEGIN, [[0, still(rest)], [settles, rest], ...stirs, [between - stirred, rest], [leaves, still(rest)]]);
  }

  /** Nothing for some seconds, and then there, a while there and back. */
  export function stir(rest: playRows.IShown, to: playRows.IShown, [after, rise, hold, fall]: readonly [after: number, rise: number, hold: number, fall: number]): readonly playRows.IRow[] {
    return [[after, rest], [rise, to], ...(hold === 0 ? [] : [[hold, to] as const]), [fall, rest]];
  }

  /** Nothing for some seconds, and then there and back again and again. */
  export function beats(rest: playRows.IShown, to: playRows.IShown, { after, count, seconds }: { readonly after: number; readonly count: number; readonly seconds: number }): readonly playRows.IRow[] {
    return [...(after === 0 ? [] : [[after, rest] as const]), ...Array.from({ length: count }, (): readonly playRows.IRow[] => [[seconds / 2, to], [seconds / 2, rest]]).flat()];
  }

  /** The end of a hand on a site of the own skin. */
  export function lies(end: string, on: string, degrees: number = 50): NonNullable<setCase.IPosition["meets"]>[number] {
    return [end, facing(onPart("a", on)), tilted(degrees)];
  }

  /** Each hand on the outside of the other upper arm. */
  export const CROSSED: IHands = { hands: onSides({ fingers: FINGERS.eased }), meets: [lies("leftPalm", "rightUpperArmOuter"), lies("rightPalm", "leftUpperArmOuter")] };

  /** Both palms on the back of the head. */
  export const BEHIND_HEAD: IHands = {
    hands: onSides({ fingers: FINGERS.eased }), meets: SIDES.map((side) => [`${side}Palm`, facing(onPart("a", "headBack")), { ...tilted(50), x: bounded(0.06) }] as const),
  };

  /** Both palms on the front of the thighs. */
  export const ON_THIGHS: IHands = { hands: onSides({ fingers: FINGERS.eased }), meets: SIDES.map((side) => lies(`${side}Palm`, `${side}ThighFront`)) };

  /** One hand in the other before the body, so far beside the height of the chest and ahead of it. */
  export function clasped(up: sized.ILength = 0, ahead: sized.ILength = limbs.arm(0.42), right: NonNullable<handCase.IHand["fingers"]> = FINGERS.clasped): IHands {
    return {
      hands: { left: { fingers: FINGERS.clasped, at: { out: 0, up, ahead, fingers: { x: -0.5, y: 0.5, z: 0.7 }, palm: AXES.up } }, right: { fingers: right } },
      meets: [["rightPalm", facing(onPart("a", "leftPalm")), propAct.nearly(20)]],
    };
  }
}

const ALWAYS: setCase.ISet["balanced"] = [{ bodies: ["a"], from: "begin", to: null }];
