import type { AutoMovieHumanSide, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "./beat";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { still } from "./still";

/**
 * The person `a` stands, walks some steps in a style and stands again, the last foot beside the
 * one before: the act `walk`. Foot number `n`, counted from 1, leaves the ground at the moment
 * `off<n>`, passes at `mid<n>` and lands at `land<n>`, and `settled` is the last moment.
 *
 * Every number of a style is chosen by its author. Lengths of a body are asked nowhere: each foot
 * is led on from where it stood.
 */
export function walkCase(name: string, style: walkCase.IStyle): IStagedCase {
  const { step, seconds, steps = 5, wears = {}, hands, also = [] } = style;
  const last: number = walkCase.landsAt(style, steps) + SETTLE;
  const footed = (index: number): AutoMovieHumanSide => ((index % 2 === 1) === ((style.first ?? "left") === "left") ? "left" : "right");
  // Hands go with the feet of the other side and hang at the end.
  const strokes = Array.from({ length: steps }, (_, index): handCase.IStroke => {
    const landed: AutoMovieHumanSide = footed(index + 1);
    return { arrives: index === 0 ? LOAD + seconds : seconds, hands: Object.fromEntries(SIDES.map((side) => [side, hands(side !== landed)])) };
  });
  return handCase(`walking-style-${name}`, {
    back: null, stands: () => [walked(style, footed)],
    strokes: [strokes[0]!, ...strokes.slice(1), { arrives: SETTLE, hands: Object.fromEntries(SIDES.map((side) => [side, { at: walkCase.armAt(0, 12) }])) }],
    also: [
      ...(Object.keys(wears).length === 0 ? [] : [playRows("carries", walkCase.BEGIN, [[0, still(wears)], [CARRIED, wears], [last - walkCase.BEGIN - 2 * CARRIED, wears], [CARRIED, still(wears)]])]),
      promised("the body goes along", here(), at("walk/land3"), { type: "distance", from: held(onPart("a"), at("walk/land1")), to: onPart("a"), along: directed(style) }, { least: 0.7 * step }),
      ...also,
    ],
  });
}
export namespace walkCase {
  /** How somebody walks. */
  export interface IStyle {
    /** Metres of one step. */
    readonly step: number;

    /** Seconds from the landing of one foot to that of the other. */
    readonly seconds: number;

    /**
     * Number of steps, an even one sideways. Five when absent.
     *
     * @minimum 3
     */
    readonly steps?: number;

    /** The foot that goes first. The left one when absent. */
    readonly first?: AutoMovieHumanSide;

    /**
     * Where the person goes, who faces ahead all the way. Sideways the first foot, which is the
     * one of that side, steps out and the other one follows. Ahead when absent.
     */
    readonly way?: "ahead" | "back" | "left";

    /** Share of a step for which both feet bear. 0.22 when absent. */
    readonly shared?: number;

    /** Metres by which a sole passes over the ground. 0.05 when absent. */
    readonly lift?: number;

    /** Metres by which each foot comes down farther out than it stood, negative toward the middle, and by which it passes out there. */
    readonly wide?: number;
    readonly passes?: number;

    /** Whether only the balls of the feet touch the ground on the way. */
    readonly balls?: boolean;

    /** Metres by which the hips are higher on the way than the length of the step asks for, negative when lower. */
    readonly rises?: number;

    /** Metres by which the hips are higher in the middle of a step than at a landing. 0.025 when absent. */
    readonly bobs?: number;

    /** What single landings add to their places, in order: metres to the left and ahead. */
    readonly strays?: readonly (readonly [left: number, ahead: number])[];

    /** Degrees of joints and weights of the face through the walk. */
    readonly wears?: playRows.IShown;

    /** Each hand at a landing, `ahead` when the foot of the other side lands. */
    readonly hands: (ahead: boolean) => handCase.IHand;

    /** Further acts and promises. */
    readonly also?: readonly IAutoMovieStagingStatement[];
  }

  /** Seconds of standing before the walk. */
  export const BEGIN: number = 0.3;

  /** Second of the staging at which foot number `index` lands. */
  export function landsAt({ seconds }: Pick<IStyle, "seconds">, index: number): number {
    return BEGIN + LOAD + index * seconds;
  }

  /** The palm of an arm that swings ahead by so many degrees at the shoulder and is bent by so many at the elbow. */
  export function armAt(swing: number, elbow: number, out: number = 0.2): handAt.IPlace {
    const [upper, lower] = [swing, swing + elbow].map((degrees) => (degrees * Math.PI) / 180) as [number, number];
    return {
      out, up: 0.2 - 0.27 * Math.cos(upper) - 0.31 * Math.cos(lower), ahead: 0.27 * Math.sin(upper) + 0.31 * Math.sin(lower),
      fingers: { x: 0, y: -Math.cos(lower), z: Math.sin(lower) }, palm: { x: -1, y: 0, z: 0 },
    };
  }
}

/** Steps through the contacts of both feet, and the hips with them. */
function walked(style: walkCase.IStyle, footed: (index: number) => AutoMovieHumanSide): IAutoMovieStagingGroup {
  const { step, seconds, steps = 5, way = "ahead", shared = 0.22, lift = 0.05, wide = 0, passes = 0, balls = false, rises = 0, bobs = 0.025, strays = [] } = style;
  const along = directed(style);
  // Feet that go sideways do not cross, so the second one of a pair closes up to the first.
  const gone = (index: number): number => (index <= 0 ? 0 : way === "left" ? Math.ceil(Math.min(index, steps) / 2) : Math.min(index, steps - 1)) * step;
  const outward = (side: AutoMovieHumanSide): number => (side === "left" ? 1 : -1);
  /** Metres to the left and ahead of where the foot stood at the begin. */
  const placed = (index: number): { readonly x: number; readonly z: number } => {
    const [left, ahead] = strays[index - 1] ?? [0, 0];
    return { x: gone(index) * along.x + left + (index <= 0 ? 0 : outward(footed(index)) * wide), z: gone(index) * along.z + ahead };
  };
  const root = held(onPart("a"), STAGE_START);
  const low: number = rises - 0.015 - 0.11 * step * step;
  const hips = (share: number, index: number, y: number): IAutoMovieMotionPlacing => {
    const middle = (landing: number): number => (gone(landing) + gone(landing - 1)) / 2;
    const far: number = middle(index - 1) + share * (middle(index) - middle(index - 1));
    return { frame: onPart("a"), in: root, place: { x: far * along.x, y, z: far * along.z }, facing: 0, spread: { distance: 0.04, angle: 8 } };
  };
  const [both, half] = [shared * seconds, ((1 - shared) * seconds) / 2];
  const each: readonly number[] = Array.from({ length: steps }, (_, index) => index + 1);
  const passing = (index: number): IAutoMovieMotionPlacing => {
    const side: AutoMovieHumanSide = footed(index);
    const [from, to] = [placed(index - 2), placed(index)];
    return footRaised(side, { x: (from.x + to.x) / 2 + outward(side) * passes, y: lift, z: (from.z + to.z) / 2 });
  };
  // Ahead and aside the heel lands first and the toes leave last. Backward it is the other way round.
  const [first, second] = way === "back" ? ["ToePads", "Heel"] : ["Heel", "ToePads"];
  const stands = (index: number, part: string, from: string, to: string | null, sets: string | null): AutoMovieMotionPassage.ICourse.IContact =>
    footing(`${footed(index)}${part}`, placed(index), { from, to, sets });
  /** The two contacts of one foot between its landing and its leaving. */
  const borne = (index: number): readonly AutoMovieMotionPassage.ICourse.IContact[] => {
    const leaves: string | null = index >= steps - 1 ? null : `off${index + 2}`;
    if (index <= 0) return balls
      ? [stands(index, "Heel", "begin", "off1", null), stands(index, "ToePads", "begin", leaves, null)]
      : [stands(index, first!, "begin", index < 0 ? "off1" : "land1", null), stands(index, second!, "begin", leaves, null)];
    if (balls) return [stands(index, "ToePads", `land${index}`, leaves, null), ...(leaves === null ? [stands(index, "Heel", "settled", null, `land${steps}`)] : [])];
    const flat: string = index === steps ? "settled" : `off${index + 1}`;
    return [stands(index, first!, `land${index}`, leaves === null ? null : `land${index + 1}`, null), stands(index, second!, flat, leaves, `land${index}`)];
  };
  return AutoMovieMotionPassage.course({
    id: "walk", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "off1" }, { bodies: ["a"], from: "settled", to: null }],
    beats: [
      beat("still", walkCase.BEGIN),
      ...each.flatMap((index) => [
        index === 1 ? beat("off1", LOAD) : beat(`off${index}`, both),
        beat(`mid${index}`, index === 1 ? half + both : half, { named: [passing(index)], root: hips((both + half) / seconds, index, low + bobs), ...(index === 1 ? { sets: "off1" } : {}) }),
        beat(`land${index}`, half, { root: hips(1, index, low) }),
      ]),
      beat("settled", SETTLE, { root: hips(1, steps + 1, 0) }),
    ],
    contacts: [-1, 0, ...each].flatMap(borne),
  });
}

/** The way in the axes of the person at the begin. */
function directed({ way = "ahead" }: Pick<walkCase.IStyle, "way">): { readonly x: number; readonly y: number; readonly z: number } {
  return way === "left" ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: way === "back" ? -1 : 1 };
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Seconds in which the weight leaves the first foot, of the stand at the end, and in which a bearing comes and goes. */
const LOAD: number = 0.35;
const SETTLE: number = 0.5;
const CARRIED: number = 0.5;
