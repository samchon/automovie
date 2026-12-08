import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

import type { IOfContext as IHumanSupportFrameOfContext } from "./IOfContext";

/**
 * The support the action is entered on: the first bearing contact on a prop or
 * a person, else the ground.
 * Parameter context: The action's context.
 * Returns: The support.
 */
export function entered(
  context: IHumanSupportFrameOfContext,
): IAutoMovieMotionHumanContactWindow.ISupport {
  // An overlay rides what its carrier stands on, even where its entry
  // still stood on the ground before the carrier began.
  if (context.carrier?.support !== undefined) return context.carrier.support;
  const bearing: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    context.entry.supports.find(
      (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        s.kind !== "grip" && s.support.kind !== "ground",
    );
  return bearing?.support ?? { kind: "ground" };
}
