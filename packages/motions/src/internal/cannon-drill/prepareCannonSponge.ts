import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanCannon } from "../../templates/cannon/AutoMovieMotionHumanCannon";
import { prepareCannonBoreInsert } from "./prepareCannonBoreInsert";

/** Prepare No. 1 sponging the field gun's bore and withdrawing the staff. */
export function prepareCannonSponge(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCannon.ISponge>,
): ReturnType<typeof prepareCannonBoreInsert> {
  return prepareCannonBoreInsert(context, "sponge");
}
