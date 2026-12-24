import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { turnedBy } from "../../../internal/test/staging/turnedBy";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "./beat";

type IBeat = AutoMovieMotionPassage.ICourse.IBeat;
type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * A person who stands walks over stated footfalls, on a level floor, round corners, sideways, back
 * or over treads, and stands again.
 *
 * Step `n`, counted from 1, leaves the ground at `off<n>`, passes the other foot at `mid<n>` and
 * lands at `land<n>`, before which the person stands at `still`. All places are counted from where
 * the person stood at the begin of the staging: metres to the left, up and ahead.
 */
export namespace walkWay {
  /** Where a person would stand over a foot: the middle below the hips, and degrees of the turn to the left. */
  export interface IPlace {
    readonly x?: number;
    readonly y?: number;
    readonly z?: number;
    readonly turn?: number;
  }

  /** One footfall. */
  export interface IStep extends IPlace {
    readonly side: AutoMovieHumanSide;

    /** Seconds since the landing before, where they are others than those of the walk. */
    readonly seconds?: number;

    /** Seconds for which both feet stand before it, beside their share of the step. */
    readonly waits?: number;

    /** Metres by which this foot is up on its way, where they are others than those of the walk. */
    readonly lifts?: number;
  }

  /** A walk. */
  export interface IWalk {
    /** The person `a` when absent. */
    readonly person?: string;
    readonly steps: readonly IStep[];

    /** Seconds from one landing to the next. */
    readonly seconds: number;

    /** Seconds of standing before, and seconds in which the weight then leaves the first foot. About a third of a second when absent. */
    readonly still?: number;
    readonly loads?: number;

    /** The part of the sole that bears. Heel and toes when absent. */
    readonly on?: "Sole" | "ToePads";

    /** Metres by which a foot is up as it passes the other one. */
    readonly lifts?: number;

    /** Metres by which the hips are higher on the way, negative when lower. As low as each step asks for when absent. */
    readonly lowers?: number;

    /** Metres by which the chest is ahead of the hips. */
    readonly leans?: number;

    /** Metres by which the hands swing ahead and back, and to the side of the hips. `null`, another act says what they do. */
    readonly arms?: { readonly swings: number; readonly out?: number } | null;

    /** Bodies that the person carries. */
    readonly carries?: readonly string[];
  }

  /** What a course takes of a walk. */
  export interface IParts {
    /** The last one is the last landing. */
    readonly beats: readonly IBeat[];

    /** All feet, the last ones until a beat or to the end, each foot alike or by its side. */
    readonly contacts: (to: string | null | Readonly<Record<AutoMovieHumanSide, string | null>>) => readonly IContact[];

    /** Where the hips are over the last footfalls. */
    readonly hips: (y: number) => IAutoMovieMotionPlacing;
    readonly balanced: AutoMovieMotionPassage.ICourse["balanced"];
  }

  /** The beats and the contacts of a walk. */
  export function parts({ person = "a", steps, seconds, still = 0.3, on = "Sole", lifts = 0.05, loads = LOAD, lowers, leans = 0, arms = { swings: 0.16 }, carries = [] }: IWalk): IParts {
    /** Where a foot stands after so many steps, and the step that brought it there, 0 for the begin. */
    const stood = (side: AutoMovieHumanSide, after: number): readonly [place: Required<IPlace>, step: number] => {
      for (let index = after; index > 0; --index) {
        const { side: own, x = 0, y = 0, z = 0, turn = 0 } = steps[index - 1]!;
        if (own === side) return [{ x, y, z, turn }, index];
      }
      return [{ x: 0, y: 0, z: 0, turn: 0 }, 0];
    };
    /** How far that foot went from where it was at the begin. It is beside the middle, so it goes round with a turn. */
    const gone = (side: AutoMovieHumanSide, { x, y, z, turn }: Required<IPlace>): Required<IPlace> => {
      const [own, angle] = [side === "left" ? BESIDE : -BESIDE, turn * RADIANS];
      return { x: x + own * (Math.cos(angle) - 1), y, z: z - own * Math.sin(angle), turn };
    };
    const between = (a: Required<IPlace>, b: Required<IPlace>, share: number): Required<IPlace> => {
      const mixed = (from: number, to: number): number => from + (to - from) * share;
      return { x: mixed(a.x, b.x), y: mixed(a.y, b.y), z: mixed(a.z, b.z), turn: mixed(a.turn, b.turn) };
    };
    const root = ({ x, y, z, turn }: Required<IPlace>, lower: number): IAutoMovieMotionPlacing =>
      ({ frame: onPart(person), in: held(onPart(person), STAGE_START), place: { x, y: y + lower, z }, facing: normal(turn), spread: { distance: 0.04, angle: 8 } });
    const trunk = ({ x, z, turn }: Required<IPlace>): readonly IAutoMovieMotionPlacing[] => (leans === 0 ? [] : [{
      frame: onPart(person, "chest"), in: held(onPart(person, "chest"), STAGE_START), place: { x: x + leans * Math.sin(turn * RADIANS), z: z + leans * Math.cos(turn * RADIANS) }, spread: { distance: 0.04, angle: 15 },
    }]);
    /** Neither leg grows longer, so the hips are the lower the farther both feet are apart. */
    const low = (after: number): number => {
      if (lowers !== undefined) return lowers;
      const [one, other] = [stood("left", after)[0], stood("right", after)[0]];
      return -0.02 - 0.11 * ((one.x - other.x) ** 2 + (one.z - other.z) ** 2);
    };
    const middle = (after: number): Required<IPlace> => between(stood("left", after)[0], stood("right", after)[0], 0.5);
    const hands = (landed: AutoMovieHumanSide, last: boolean): readonly IAutoMovieMotionPlacing[] => (arms === null ? [] : SIDES.map((side) => {
      const { swings, out = 0.24 } = arms;
      const z: number = 0.04 + (last ? 0 : side === landed ? -0.8 * swings : swings);
      // An almost straight arm from a shoulder half a metre over the hips.
      return { frame: onPart(person, `${side}Palm`), in: onPart(person), place: { x: side === "left" ? out : -out, y: 0.5 - Math.sqrt(Math.max(0.05, 0.3 - (out - 0.2) ** 2 - z ** 2)), z }, spread: { distance: 0.05, angle: 40 } };
    }));
    const raised = (side: AutoMovieHumanSide, from: Required<IPlace>, to: Required<IPlace>, up: number): IAutoMovieMotionPlacing => {
      const [sole, { x, z }] = [onPart(person, `${side}${on}`), between(gone(side, from), gone(side, to), 0.5)];
      return { frame: sole, in: facing(held(sole, STAGE_START)), place: { x, y: Math.max(from.y, to.y) + up, z }, spread: { distance: 0.03, angle: 25 } };
    };
    const beats = steps.flatMap(({ side, seconds: own = seconds, waits = 0, lifts: up = lifts }, before): readonly IBeat[] => {
      const [index, last] = [before + 1, before + 1 === steps.length];
      const [from, to] = [stood(side, before)[0], stood(side, index)[0]];
      const [left, comes] = [middle(before), middle(index)];
      const swings: number = ((1 - SHARED) * own) / 2;
      const lands: number = low(index);
      const bearing: Required<IPlace> = stood(side === "left" ? "right" : "left", before)[0];
      return [
        // From standing the weight goes over the foot that stays before the other one leaves.
        beat(`off${index}`, (index === 1 ? loads : SHARED * own) + waits, index === 1 ? { root: root({ ...left, x: left.x + (side === "left" ? -0.04 : 0.04) }, lands / 2), sets: "still" } : waits > 0 ? { root: root(between(left, bearing, 0.4), low(before)), named: hands(side, true) } : {}),
        beat(`mid${index}`, swings, { root: root(between(left, comes, 0.5), (low(before) + lands) / 2 + 0.02), named: [raised(side, from, to, up), ...trunk(between(left, comes, 0.5))] }),
        beat(`land${index}`, swings, { root: root(comes, last && on === "Sole" ? 0 : lands), named: [...trunk({ ...comes }), ...hands(side, last)] }),
      ];
    });
    const contact = (side: AutoMovieHumanSide, place: Required<IPlace>, from: string, to: string | null): IContact => {
      const [sole, { x, y, z, turn }] = [onPart(person, `${side}${on}`), gone(side, place)];
      // The outward normal of a sole looks down, so its axes run and turn the other way round.
      return { a: facing(shifted(held(sole, STAGE_START), { x: -x, y: -y, z }, turnedBy("y", -turn))), b: sole, hold: LEVEL, from, to, sets: null };
    };
    const next = (side: AutoMovieHumanSide, after: number): number => steps.findIndex(({ side: own }, index) => index >= after && own === side) + 1;
    return {
      beats: [beat("still", still), ...beats],
      contacts: (to) => {
        const until = (side: AutoMovieHumanSide, after: number): string | null => (next(side, after) > 0 ? `off${next(side, after)}` : to === null || typeof to === "string" ? to : to[side]);
        return [
          ...SIDES.map((side) => contact(side, stood(side, 0)[0], "begin", until(side, 0))),
          ...steps.map(({ side }, before) => contact(side, stood(side, before + 1)[0], `land${before + 1}`, until(side, before + 1))),
        ];
      },
      hips: (y) => root(middle(steps.length), y), balanced: [{ bodies: [person, ...carries], from: "begin", to: "still" }, { bodies: [person, ...carries], from: `land${steps.length}`, to: null }],
    };
  }

  /** The walk alone. The feet stay where they came to until the staging ends. */
  export function walks({ id = "goes", from = STAGE_START, ...walk }: IWalk & { readonly id?: string; readonly from?: IAutoMovieInstantReference }): IAutoMovieStagingGroup {
    const { beats: [first, ...others], contacts, balanced } = parts(walk);
    return AutoMovieMotionPassage.course({ id, location: here(), from, beats: [first!, ...others], contacts: contacts(null), balanced });
  }

  /** Seconds from the begin to the last landing. */
  export function lasts({ steps, seconds, still = 0.3, loads = LOAD }: Pick<IWalk, "steps" | "seconds" | "still" | "loads">): number {
    return steps.reduce((sum, { seconds: own = seconds, waits = 0 }, index) => sum + waits + (index === 0 ? loads + (1 - SHARED) * own : own), still);
  }

  /** Where the hips are at the end: over the middle of both feet. */
  export function ends(steps: readonly IStep[]): Required<IPlace> {
    const { side, ...last } = steps.at(-1)!;
    const other: IPlace = [...steps].reverse().find((step) => step.side !== side) ?? {};
    const mean = (of: keyof IPlace): number => ((last[of] ?? 0) + (other[of] ?? 0)) / 2;
    return { x: mean("x"), y: mean("y"), z: mean("z"), turn: mean("turn") };
  }

  /** Further steps, counted from where the first ones ended and along the same axes. The feet go on in turn. */
  export function then(steps: readonly IStep[], more: readonly IStep[]): readonly IStep[] {
    const { x = 0, y = 0, z = 0, turn = 0, side } = steps.at(-1)!;
    return [...steps, ...more.map((step, index): IStep => ({
      ...step, x: x + (step.x ?? 0), y: y + (step.y ?? 0), z: z + (step.z ?? 0), turn: turn + (step.turn ?? 0), side: (index % 2 === 0) === (side === "left") ? "right" : "left",
    }))];
  }


  /** A way over the floor. */
  export interface IWay {
    /** Corners behind the begin. */
    readonly points: readonly [IPlace, ...IPlace[]];

    /** Metres of a step, about. */
    readonly step: number;

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieHumanSide;

    /** Degrees to which the person faces all the way, and at the end. Along the way when absent. */
    readonly faces?: number;
    readonly ends?: number;

    /** Whether the second foot closes up to the first one each time, as in a way to the side. */
    readonly closes?: boolean;
  }

  /** Even steps along corners. The person turns on the spot where the way begins or ends in another direction than the one faced. */
  export function along({ points, step, first = "right", faces, ends, closes = false }: IWay): readonly IStep[] {
    const corners: readonly { readonly x: number; readonly z: number }[] = [{ x: 0, z: 0 }, ...points.map(({ x = 0, z = 0 }) => ({ x, z }))];
    const lengths: readonly number[] = corners.slice(1).map(({ x, z }, index) => Math.hypot(x - corners[index]!.x, z - corners[index]!.z));
    const whole: number = lengths.reduce((sum, length) => sum + length, 0);
    const count: number = Math.max(1, Math.round(whole / step));
    const placeAt = (metres: number): Required<Omit<IPlace, "y">> => {
      let [index, rest] = [0, metres];
      while (index < lengths.length - 1 && rest > lengths[index]!) rest -= lengths[index++]!;
      const [from, to] = [corners[index]!, corners[index + 1]!];
      const share: number = lengths[index] === 0 ? 0 : rest / lengths[index]!;
      return { x: from.x + (to.x - from.x) * share, z: from.z + (to.z - from.z) * share, turn: faces ?? Math.atan2(to.x - from.x, to.z - from.z) / RADIANS };
    };
    const places = Array.from({ length: count }, (_, index) => placeAt(((index + 1) * whole) / count));
    const way = closes ? places.flatMap((place) => [place, place]) : [...places, places.at(-1)!];
    const [begin, last] = [placeAt(0), places.at(-1)!];
    const all = [...onTheSpot({ x: 0, z: 0, turn: 0 }, begin.turn, SHARP), ...way, ...(ends === undefined ? [] : onTheSpot(last, ends, 0))];
    // Turns go on from each other without a jump of a whole one.
    let turned = 0;
    return all.map(({ turn, ...place }, index) => {
      turned += normal(turn - turned);
      return { ...place, turn: turned, side: (index % 2 === 0) === (first === "left") ? "left" : "right" };
    });
  }

  /** Steps on the spot, each of no more than an eighth of a turn, and one that closes. */
  export function turns(degrees: number, first: AutoMovieHumanSide = degrees < 0 ? "right" : "left"): readonly IStep[] {
    return onTheSpot({ x: 0, z: 0, turn: 0 }, degrees, 0).map((place, index) => ({ ...place, side: (index % 2 === 0) === (first === "left") ? "left" : "right" }));
  }

  function onTheSpot(place: Required<Omit<IPlace, "y">>, turn: number, ignores: number): readonly Required<Omit<IPlace, "y">>[] {
    const whole: number = normal(turn - place.turn);
    if (Math.abs(whole) <= ignores) return [];
    const count: number = Math.max(1, Math.ceil(Math.abs(whole) / 45));
    const each = Array.from({ length: count }, (_, index) => ({ ...place, turn: place.turn + (whole * (index + 1)) / count }));
    return [...each, each.at(-1)!];
  }
}

/** Seconds in which the weight leaves the first foot, and the share of a step for which both feet bear. */
const LOAD: number = 0.35;
const SHARED: number = 0.22;

/** Metres from the middle to each foot, and degrees that the first step of a way takes along. */
const BESIDE: number = 0.09;
const SHARP: number = 50;
const RADIANS: number = Math.PI / 180;
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

const ZERO = { type: "held", value: 0 } as const;
const bounded = (degrees: number) => ({ type: "bounded", least: -degrees, most: degrees }) as const;
const LEVEL: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(15), turnY: bounded(12), turnZ: bounded(10) };

/** The same turn between minus and plus half a whole one. */
function normal(degrees: number): number {
  return Math.atan2(Math.sin(degrees * RADIANS), Math.cos(degrees * RADIANS)) / RADIANS;
}
