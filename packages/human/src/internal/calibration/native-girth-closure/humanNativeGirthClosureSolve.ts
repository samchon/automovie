import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import type { AutoMovieHumanNativeGirthClosure } from "../../../generation/body/measurement/AutoMovieHumanNativeGirthClosure";
import { humanConicSectionClamp } from "../../conic/conic-section/humanConicSectionClamp";
import { humanNativeGirthClosureShift } from "./humanNativeGirthClosureShift";
import { humanNativeGirthClosureTape } from "./humanNativeGirthClosureTape";

/**
 * The section closed on a girth: the fullness at which its taut tape measures `girth`, its extremes as given.
 *
 * @param values The section's field vector, its extremes already at the site's breadth and depth.
 * @param layout Its layout.
 * @param girth The published girth at the site, a taut tape's length, mm.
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
