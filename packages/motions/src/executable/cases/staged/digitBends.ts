import type { AutoMovieHumanSide } from "@automovie/interface";

import type { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import { AutoMovieMotionGrip } from "../../../templates/interaction/handling/AutoMovieMotionGrip";

/** The digits of one hand of any person in a shape, for an act that needs at least one of them. */
export function digitBends(person: string, side: AutoMovieHumanSide, shape: keyof typeof FINGERS): readonly [IAutoMovieMotionBend, ...IAutoMovieMotionBend[]] {
  return AutoMovieMotionGrip.shape({ body: person, side }, shape);
}
