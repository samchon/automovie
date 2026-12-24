import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import { FINGERS } from "./FINGERS";
import { fingerBends } from "./fingerBends";

/** The digits of one hand of any person in a shape, for an act that needs at least one of them. */
export function digitBends(person: string, side: AutoMovieHumanSide, shape: keyof typeof FINGERS): readonly [IAutoMovieMotionBend, ...IAutoMovieMotionBend[]] {
  const [first, ...others] = fingerBends(side, FINGERS[shape]).map((bend): IAutoMovieMotionBend => ({ ...bend, coordinate: { ...bend.coordinate, body: person } }));
  return [first!, ...others];
}
