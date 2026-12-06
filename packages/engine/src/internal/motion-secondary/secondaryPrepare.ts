import type { IAutoMovieSecondaryChain } from "@automovie/interface";
import { prepareSecondaryChain } from "../secondary-motion/prepareSecondaryChain";

import { SECONDARY_STEP } from "../secondary-motion/SECONDARY_STEP";

/**
 * Prepare a dangling chain to lag and settle behind its anchor.
 */
export function secondaryPrepare(
  props: IAutoMovieSecondaryChain.IProps,
): IAutoMovieSecondaryChain.ISuccess | IAutoMovieSecondaryChain.IFailure {
  return prepareSecondaryChain(props, props.step ?? SECONDARY_STEP);
}
