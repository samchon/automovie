import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanCannon } from "../../templates/cannon/AutoMovieMotionHumanCannon";
import { prepareCannonBoreInsert } from "./prepareCannonBoreInsert";

/** Prepare No. 1 ramming the charge home down the field gun's bore. */
export function prepareCannonRam(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCannon.IRam>,
): ReturnType<typeof prepareCannonBoreInsert> {
  return prepareCannonBoreInsert(context, "rammer");
}
