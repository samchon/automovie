import type { AutoMovieBodySide, IAutoMovieFrameOffset, IAutoMovieStagingStatement } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { OPEN } from "../../../internal/statement/OPEN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionTouch } from "../../../templates/interaction/touch/AutoMovieMotionTouch";
import type { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import type { laidOn } from "./laidOn";
import { playRows } from "./playRows";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * Two standing persons, `a` at the origin and `b` before them, touch each other in the acts
 * `touch0`, `touch1` and so on. Then hands go back to where they hung, and a face to where it was.
 */
export function partnerCase(name: string, { partner = {}, touches, wears, back = 0.5, also = () => [] }: partnerCase.IShown): IStagedCase {
  const [{ arrives: comes }] = touches;
  const shown: number = touches.reduce((sum, touch) => sum + lastingOf(touch), 0);
  const { z = 0.5, facing: turned = 180, ...other } = partner;
  return companyCase(name, {
    seconds: BEGIN + shown + back + 0.3,
    persons: [{ id: "a" }, { id: "b", ...(other.person === undefined ? {} : { person: other.person }), at: { x: other.x ?? 0, y: 0, z }, facing: turned }],
    does: () => [
      ...touches.map((touch, index) => {
        const { arrives, lasts, ends } = touch;
        const last: boolean = index === touches.length - 1;
        const [first, ...others] = ends.map((end, order) => endOf(end, {
          arrives, lasts, back: last ? back : null,
          // One end of a hand brings its fingers along and takes the hand back.
          leads: ends.findIndex(({ end: site, who = "a" }) => who === (end.who ?? "a") && partOf(site) === partOf(end.end)) === order,
        }));
        return AutoMovieMotionTouch.touch({ id: `touch${index}`, location: here(), from: index === 0 ? at(STAGE_START.id, BEGIN) : at(`touch${index - 1}/leaves`), ends: [first!, ...others], arrives, lasts, stance: UNSTATED });
      }),
      ...(wears === undefined ? [] : [playRows("wears", BEGIN, [[0, still(wears)], [comes, wears], [shown - comes, wears], [back, still(wears)]])]),
      ...also(),
    ],
  });
}
export namespace partnerCase {
  /** Who stands where, and what they touch. */
  export interface IShown {
    /** Who `b` is, metres from the origin and the facing in degrees. An average man half a metre ahead who faces `a` when absent. */
    readonly partner?: { readonly person?: companyCase.IPerson["person"]; readonly x?: number; readonly z?: number; readonly facing?: number };

    /**
     * The touches in order.
     *
     * @minItems 1
     */
    readonly touches: readonly [ITouch, ...ITouch[]];

    /** Weights of the face and degrees of joints of `a` that come with the first touch and go after the last one. */
    readonly wears?: playRows.IShown;

    /** Seconds in which hands and faces go back. Half a second when absent. */
    readonly back?: number;

    /** Further acts and promises. */
    readonly also?: () => readonly IAutoMovieStagingStatement[];
  }

  /** One touch. */
  export interface ITouch {
    /** Seconds since the touch before was left. */
    readonly arrives: number;

    /** Seconds for which it stays, more than 0. Pats have the time of their passes. */
    readonly lasts: number;

    /**
     * What lies where.
     *
     * @minItems 1
     */
    readonly ends: readonly [IEnd, ...IEnd[]];
  }

  /** One end on the skin of the other person. */
  export interface IEnd {
    /** Who touches. `a` when absent. */
    readonly who?: "a" | "b";

    /** Site of whoever touches. */
    readonly end: string;

    /** Site of the other person. */
    readonly on: string;

    /** Metres beside it in its axes, whose `+Y` looks out of the skin. */
    readonly shift?: IAutoMovieFrameOffset.IShift;

    /** Degrees by which the end may tilt. 40 when absent. */
    readonly tilt?: number;

    /** Shape of the hand. As it hangs when absent. */
    readonly fingers?: keyof typeof FINGERS;

    /**
     * What it does there: it is lifted to a place and comes down again as often as stated, it is
     * drawn through places, or it stops before the skin. It lies still when absent. Places are
     * metres in the axes of the site.
     */
    readonly moves?: { readonly type: "pats"; readonly away: IAutoMovieFrameOffset.IShift; readonly count: number } | { readonly type: "rubs"; readonly way: readonly [IPoint, IPoint, ...IPoint[]] } | { readonly type: "misses"; readonly by: number };
  }

  /** Metres along `+X` and `+Z` of a site. */
  export type IPoint = readonly [x: number, z: number];
}

/** What one end of a touch does. */
function endOf(
  { who = "a", end, on, shift, tilt = 40, fingers, moves }: partnerCase.IEnd,
  { arrives, lasts, back, leads }: { readonly arrives: number; readonly lasts: number; readonly back: number | null; readonly leads: boolean },
): AutoMovieMotionTouch.IEnd {
  const [skin, place]: readonly [laidOn.ISkin, laidOn.ISkin] = [[who, end], [who === "a" ? "b" : "a", on]];
  const site = shifted(onPart(...place), shift);
  const comes = onPart(...skin);
  const hold = tilted(tilt);
  const part: string = partOf(end);
  const home = part === "head" ? onPart(who, part) : onPart(who, `${part}Palm`);
  const beside: AutoMovieMotionTouch.IBeside = {
    shape: fingers === undefined || !leads || part === "head" ? null : { bends: digitBends(who, part as AutoMovieBodySide, fingers), arrives },
    returns: back === null || !leads ? null : { end: home, target: held(home, STAGE_START), arrives: back, stance: UNSTATED },
  };
  switch (moves?.type) {
    case undefined: return { ...beside, type: "rests", touch: { a: site, b: comes, hold }, strokes: null };
    case "misses": return { ...beside, type: "misses", place: { end: comes, target: facing(shifted(site, { y: moves.by })), hold, stance: UNSTATED } };
    case "rubs": {
      const [first, second, ...others] = moves.way.map(([x, z]) => ({ place: { x, y: 0, z } }));
      return {
        ...beside, type: "slides",
        slides: { a: site, b: comes, hold: { ...hold, x: OPEN, y: ZERO, z: OPEN }, way: { points: [first!, second!, ...others], attitude: { type: "free" }, pace: { type: "eased" } } },
      };
    }
    case "pats": {
      const lifted: AutoMovieMotionReach.IRepeat.IPlace = { end: comes, target: facing(shifted(site, moves.away)), hold, share: 0.5, sets: 1 };
      return { ...beside, type: "taps", taps: { places: [lifted], touches: [{ a: site, b: comes, hold, from: 0.85, to: 1, sets: null }], period: { least: lasts / moves.count, most: lasts / moves.count }, count: moves.count } };
    }
  }
}

/** The hand to which a site belongs, or the head. */
function partOf(site: string): AutoMovieBodySide | "head" {
  return /^left.*(Palm|Pad|Tip|HandBack)$/.test(site) ? "left" : /^right.*(Palm|Pad|Tip|HandBack)$/.test(site) ? "right" : "head";
}

/** Pats have no way of their own, so only their passes count. */
function lastingOf({ arrives, lasts, ends }: partnerCase.ITouch): number {
  return ends.every(({ moves }) => moves?.type === "pats") ? lasts : arrives + lasts;
}

/** Seconds of standing before the first touch sets out. */
const BEGIN: number = 0.3;
