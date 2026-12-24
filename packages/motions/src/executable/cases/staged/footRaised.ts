import type { AutoMovieHumanSide } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";

/** The sole of a foot of the person `a` in the air, some metres to the left, up and ahead of where it stood at the begin. An axis that is not stated is open. */
export function footRaised(side: AutoMovieHumanSide, place: { readonly x?: number; readonly y: number; readonly z?: number }): IAutoMovieMotionPlacing {
  const sole = onPart("a", `${side}Sole`);
  return { frame: sole, in: facing(held(sole, STAGE_START)), place, spread: { distance: 0.03, angle: 20 } };
}
