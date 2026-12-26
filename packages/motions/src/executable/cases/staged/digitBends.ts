import type { AutoMovieBodySide } from "@automovie/interface";

import type { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import { grip } from "../../../internal/handling/grip";

/** The digits of one hand of any person in a shape, for an act that needs at least one of them. */
export function digitBends(person: string, side: AutoMovieBodySide, shape: keyof typeof FINGERS): readonly [IAutoMovieMotionBend, ...IAutoMovieMotionBend[]] {
  return grip.shape({ body: person, side }, shape);
}
