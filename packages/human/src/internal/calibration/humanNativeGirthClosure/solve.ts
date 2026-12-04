import type { IAutoMovieHumanConicSection } from "@automovie/interface";
import { AutoMovieHumanConicSection } from "../../../generation/AutoMovieHumanConicSection";
import type { AutoMovieHumanNativeGirthClosure } from "../../../generation/AutoMovieHumanNativeGirthClosure";

import { tape } from "./tape";
import { shift } from "./shift";

type IClosed = AutoMovieHumanNativeGirthClosure.IClosed;

export function solve(values: readonly number[], layout: IAutoMovieHumanConicSection.ILayout, girth: number): IClosed {
  if (girth <= 0) throw new Error("girth closure: the girth must be positive");
  const given: number = tape(values, layout);
  if (given === girth) return { fullness: 0, values, tape: given };

  // Past this shift every share stands at one of the model's bounds, whatever it was: the bracket holds every reachable section.
  const edge: number = AutoMovieHumanConicSection.clamp(0);
  const limit: number = 2 * Math.log((1 - edge) / edge);
  let [low, high]: [number, number] = [-limit, limit];
  const [least, most]: [number, number] = [
    tape(shift(values, layout, low), layout),
    tape(shift(values, layout, high), layout),
  ];
  if (girth < least || girth > most)
    throw new Error("girth closure: a girth of " + girth + " mm lies outside what these extremes can measure, " + least + " to " + most + " mm");
  for (let k: number = 0; k < HALVINGS; ++k) {
    const middle: number = (low + high) / 2;
    if (tape(shift(values, layout, middle), layout) < girth) low = middle;
    else high = middle;
  }
  const fullness: number = (low + high) / 2;
  const closed: number[] = shift(values, layout, fullness);
  return { fullness, values: closed, tape: tape(closed, layout) };
}

/*
 * Halvings of the bracket: each halves the fullness interval, so sixty take a bracket of 14 to 1e-17, under one unit of a double.
 */
const HALVINGS: number = 60;
