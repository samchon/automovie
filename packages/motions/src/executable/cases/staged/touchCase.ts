import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionTouch } from "../../../templates/interaction/touch/AutoMovieMotionTouch";
import type { IStagedCase } from "./IStagedCase";
import { fingerBends } from "./fingerBends";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { standingCase } from "./standingCase";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * The person `a` stands, touches places one after another in the acts `touch0`, `touch1` and so on,
 * and lets the hands go back to where they hung.
 *
 * A hand that touches nothing is promised to stay where it hangs, unless an act of its own leads the body.
 */
export function touchCase(name: string, { touches, wears, back = 0.5, also = [], stands }: touchCase.IShown): IStagedCase {
  const [{ arrives: comes }] = touches;
  const shown: number = touches.reduce((sum, { arrives, lasts }) => sum + arrives + lasts, 0);
  const acts = (): readonly IAutoMovieStagingStatement[] => touches.map(({ arrives, lasts, ends, fingers = {} }, index) => {
    const [first, ...others] = ends.map(([end, on, tilt = 35], order): AutoMovieMotionTouch.IEnd => {
      const side: AutoMovieHumanSide = sideOf(end);
      // One end of a hand brings its fingers along and takes the hand back.
      const leads: boolean = ends.findIndex(([other]) => sideOf(other) === side) === order;
      const [bend, ...bends] = leads ? fingerBends(side, fingers[side] ?? {}) : [];
      const palm: IAutoMovieFrameReference = onPart("a", `${side}Palm`);
      return {
        type: "rests", strokes: null,
        touch: { a: typeof on === "string" ? onPart("a", on) : on, b: onPart("a", end), hold: tilted(tilt) },
        shape: bend === undefined ? null : { bends: [bend, ...bends], arrives },
        returns: leads && index === touches.length - 1 ? { end: palm, target: held(palm, STAGE_START), arrives: back, stance: UNSTATED } : null,
      };
    });
    return AutoMovieMotionTouch.touch({
      id: `touch${index}`, location: here(), from: index === 0 ? at(STAGE_START.id, BEGIN) : at(`touch${index - 1}/leaves`),
      ends: [first!, ...others], arrives, lasts, stance: UNSTATED,
    });
  });
  const rests: readonly AutoMovieHumanSide[] = SIDES.filter((side) => stands === undefined && !touches.some(({ ends }) => ends.some(([end]) => sideOf(end) === side)));
  return standingCase(name, BEGIN + shown + back + 0.3, () => [
    ...acts(),
    ...(wears === undefined ? [] : [playRows("wears", BEGIN, [[0, still(wears)], [comes, wears], [shown - comes, wears], [back, still(wears)]])]),
    ...rests.map((side) => promised(`the ${side} hand stays`, here(), at("touch0/contact"),
      { type: "distance", from: held(onPart("a", `${side}Palm`), STAGE_START), to: onPart("a", `${side}Palm`) }, { most: 0.05 })),
    ...also,
  ], stands);
}
export namespace touchCase {
  /** What a person touches with the hands. */
  export interface IShown {
    /**
     * The touches in order.
     *
     * @minItems 1
     */
    readonly touches: readonly [ITouch, ...ITouch[]];

    /** Weights of the face and degrees of joints that come with the first touch and go after the last one. */
    readonly wears?: playRows.IShown;

    /** Seconds in which the hands go back. Half a second when absent. */
    readonly back?: number;

    /** Further acts and promises. */
    readonly also?: readonly IAutoMovieStagingStatement[];

    /** What bears the person and leads the hips and the trunk. Both feet stay where they are when it is absent. */
    readonly stands?: () => readonly IAutoMovieStagingStatement[];
  }

  /** One touch. */
  export interface ITouch {
    /** Seconds since the touch before was left. */
    readonly arrives: number;

    /** Seconds for which it stays, more than 0. */
    readonly lasts: number;

    /**
     * Sites of the hands, where each one lies, and the degrees by which it may be tilted there, 35
     * when absent. A place is a site of the person or a frame whose `+Y` looks out of the skin.
     *
     * @minItems 1
     */
    readonly ends: readonly [IEnd, ...IEnd[]];

    /** The fingers of each hand where they change. A digit that is led by a touch of its own is not named. */
    readonly fingers?: Readonly<Partial<Record<AutoMovieHumanSide, fingerBends.IFingers>>>;
  }

  export type IEnd = readonly [end: `${AutoMovieHumanSide}${string}`, on: string | IAutoMovieFrameReference, tilt?: number];
}

function sideOf(end: string): AutoMovieHumanSide {
  return end.startsWith("left") ? "left" : "right";
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Seconds of standing before the first touch sets out. */
const BEGIN: number = 0.3;
