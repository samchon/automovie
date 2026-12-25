import type { AutoMovieBodySide, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionWalk } from "../../../templates/locomotion/walking/AutoMovieMotionWalk";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import { handCase } from "./handCase";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { still } from "../../../internal/expression/still";

/**
 * The person `a` stands, walks some steps in a style and stands again, the last foot beside the
 * one before: the act `walk`. Foot number `n`, counted from 1, leaves the ground at the moment
 * `off<n>`, passes at `mid<n>` and lands at `land<n>`, and `settled` is the last moment.
 *
 * Every number of a style is chosen by its author.
 */
export function walkCase(name: string, style: walkCase.IStyle): IStagedCase {
  const { step, steps = 5, first = "left", way = "ahead", wide = 0, balls = false, strays = [], wears = {}, hands, meets, also = [], shared = 0.22, ...walk } = style;
  const { seconds } = walk;
  const along: IAutoMovieVector3 = AXES[way];
  const last: number = walkCase.landsAt(style, steps) + SETTLE;
  const footed = (index: number): AutoMovieBodySide => ((index % 2 === 1) === (first === "left") ? "left" : "right");
  // The last foot closes up. Feet that go sideways do not cross, so there the second one of a pair does.
  const footfalls = Array.from({ length: steps }, (_, before): AutoMovieMotionWalk.IStep => {
    const [side, far] = [footed(before + 1), (way === "left" ? Math.ceil((before + 1) / 2) : Math.min(before + 1, steps - 1)) * step];
    const [left, ahead] = strays[before] ?? [0, 0];
    return { side, x: far * along.x + left + outOf(side) * wide, z: far * along.z + ahead };
  });
  // Hands go with the feet of the other side and hang at the end.
  const strokes = Array.from({ length: steps }, (_, index): handCase.IStroke => {
    const landed: AutoMovieBodySide = footed(index + 1);
    return { arrives: index === 0 ? LOAD + seconds : seconds, hands: Object.fromEntries(SIDES.map((side) => [side, hands(side !== landed)])), ...(meets === undefined ? {} : { meets }) };
  });
  return handCase(`walking-style-${name}`, {
    back: null,
    // Both feet bear before the first step for as long as before each other one.
    stands: () => [AutoMovieMotionWalk.walk({
      ...walk, id: "walk", location: here(), from: STAGE_START, body: "a", by: "scene", steps: footfalls, shared, still: walkCase.BEGIN, loads: LOAD + shared * seconds, settles: SETTLE, arms: null,
      on: balls ? BALLS : way === "back" ? BACK : ROLLS,
    })],
    strokes: [strokes[0]!, ...strokes.slice(1), { arrives: SETTLE, hands: Object.fromEntries(SIDES.map((side) => [side, { at: armAt(0, 12) }])) }],
    also: [
      ...(Object.keys(wears).length === 0 ? [] : [playRows("carries", walkCase.BEGIN, [[0, still(wears)], [CARRIED, wears], [last - walkCase.BEGIN - 2 * CARRIED, wears], [CARRIED, still(wears)]])]),
      promised("the body goes along", here(), at("walk/land3"), { type: "distance", from: held(onPart("a"), at("walk/land1")), to: onPart("a"), along }, { least: 0.7 * step }),
      ...also,
    ],
  });
}
export namespace walkCase {
  /** How somebody walks, beside what a walk of itself says. */
  export interface IStyle extends Pick<AutoMovieMotionWalk.IWalk, "seconds" | "shared" | "toes" | "lifts" | "passes" | "lowers" | "bobs"> {
    /** Metres of one step. */
    readonly step: number;

    /**
     * Number of steps, an even one sideways. Five when absent.
     *
     * @minimum 3
     */
    readonly steps?: number;

    /** The foot that goes first. The left one when absent. */
    readonly first?: AutoMovieBodySide;

    /**
     * Where the person goes, who faces ahead all the way. Sideways the first foot, which is the
     * one of that side, steps out and the other one follows. Ahead when absent.
     */
    readonly way?: "ahead" | "back" | "left";

    /** Metres by which each foot comes down farther out than it stood, negative toward the middle. */
    readonly wide?: number;

    /** Whether only the balls of the feet touch the ground on the way. */
    readonly balls?: boolean;

    /** What single landings add to their places, in order: metres to the left and ahead. */
    readonly strays?: readonly (readonly [left: number, ahead: number])[];

    /** Degrees of joints and weights of the face through the walk. */
    readonly wears?: playRows.IShown;

    /** Each hand at a landing, `ahead` when the foot of the other side lands. */
    readonly hands: (ahead: boolean) => handCase.IHand;

    /** Sites that stay on a frame through the walk, such as a palm on a hip. */
    readonly meets?: handCase.IStroke["meets"];

    /** Further acts and promises. */
    readonly also?: readonly IAutoMovieStagingStatement[];
  }

  /** Seconds of standing before the walk. */
  export const BEGIN: number = 0.3;

  /** Second of the staging at which foot number `index` lands. */
  export function landsAt({ seconds }: Pick<IStyle, "seconds">, index: number): number {
    return BEGIN + LOAD + index * seconds;
  }
}

/** Ahead and aside the heel lands first and the toes leave last. Backward it is the other way round, and on tiptoe the heels only bear while the person stands. */
const ROLLS = [{ part: "Heel", bears: "first" }, { part: "ToePads", bears: "last" }] as const;
const BACK = [{ part: "ToePads", bears: "first" }, { part: "Heel", bears: "last" }] as const;
const BALLS = [{ part: "ToePads" }, { part: "Heel", bears: "still" }] as const;

/** Seconds in which the weight leaves the first foot, of the stand at the end, and in which a bearing comes and goes. */
const LOAD: number = 0.35;
const SETTLE: number = 0.5;
const CARRIED: number = 0.5;
