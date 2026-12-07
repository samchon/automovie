import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import type { AutoMovieHumanNativeGirthClosure } from "../../../generation/AutoMovieHumanNativeGirthClosure";
import { humanConicSectionClamp } from "../../conic/conic-section/humanConicSectionClamp";
import { humanNativeGirthClosureShift } from "./humanNativeGirthClosureShift";
import { humanNativeGirthClosureTape } from "./humanNativeGirthClosureTape";

/**
 * The section closed on a girth: the fullness at which its taut tape measures `girth`, its extremes as given.
 *
 * @param values The section's field vector, its extremes already at the site's breadth and depth.
 * @param layout Its layout.
 * @param girth The published girth at the site, a taut tape's length, mm.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Bisection on a monotone function: with the extremes held the section of larger shares contains the smaller one's and a convex curve inside another is the shorter, so the tape does not fall as the fullness rises. The bracket is twice the logit of the model's share bound either way, past which every share stands at its bound from wherever it started. Precision: the tape is met to the bracket's last halving, about 1e-13 mm.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One bracket, one loop, the two public helpers.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A girth the section cannot measure at any fullness inside the layout's bounds is refused with the two tapes it can reach; no reach is moved to make room, since a breadth or a depth is its own input.
 * @evidence contracts/development/common.md#meaningful-documentation States the units, what is held, what moves and the refusal.
 * @evidence contracts/development/implementation.md#efficient-algorithms `HALVINGS` tapes, each `PHASES` radius reads.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure solve coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
 */
export function humanNativeGirthClosureSolve(values: readonly number[], layout: IAutoMovieHumanConicSection.ILayout, girth: number): IClosed {
  if (girth <= 0) throw new Error("girth closure: the girth must be positive");
  const given: number = humanNativeGirthClosureTape(values, layout);
  if (given === girth) return { fullness: 0, values, tape: given };

  // Past this shift every share stands at one of the model's bounds, whatever it was: the bracket holds every reachable section.
  const edge: number = humanConicSectionClamp(0);
  const limit: number = 2 * Math.log((1 - edge) / edge);
  let [low, high]: [number, number] = [-limit, limit];
  const [least, most]: [number, number] = [
    humanNativeGirthClosureTape(
      humanNativeGirthClosureShift(values, layout, low),
      layout,
    ),
    humanNativeGirthClosureTape(
      humanNativeGirthClosureShift(values, layout, high),
      layout,
    ),
  ];
  if (girth < least || girth > most)
    throw new Error("girth closure: a girth of " + girth + " mm lies outside what these extremes can measure, " + least + " to " + most + " mm");
  for (let k: number = 0; k < HALVINGS; ++k) {
    const middle: number = (low + high) / 2;
    if (humanNativeGirthClosureTape(humanNativeGirthClosureShift(values, layout, middle), layout) < girth) low = middle;
    else high = middle;
  }
  const fullness: number = (low + high) / 2;
  const closed: number[] = humanNativeGirthClosureShift(
    values,
    layout,
    fullness,
  );
  return {
    fullness,
    values: closed,
    tape: humanNativeGirthClosureTape(closed, layout),
  };
}

type IClosed = AutoMovieHumanNativeGirthClosure.IClosed;

/**
 * Halvings of the bracket: each halves the fullness interval, so sixty take a bracket of 14 to 1e-17, under one unit of a double.
 */
const HALVINGS: number = 60;
