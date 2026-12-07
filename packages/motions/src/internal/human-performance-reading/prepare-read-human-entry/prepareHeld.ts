import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { HeldEntry } from "./HeldEntry";

/**
 * The props in each hand at a second, with their grip sites and uses.
 */
export function prepareHeld(
  holds: readonly IAutoMovieMotionHumanSegment.IHeld[],
): (t: number) => HeldEntry {
  return (t: number): HeldEntry => {
    const taken: Partial<Record<AutoMovieHumanSide, string>> = {};
    let sites: IAutoMovieMotionHumanEntryState["holdSites"];
    const uses: Partial<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanGraspUse.IUse>
    > = {};
    for (const hold of holds) {
      if (t < hold.start || hold.end <= t) continue;
      taken[hold.side] = hold.prop;
      (sites ??= {})[hold.side] = {
        ...(hold.site === undefined ? {} : { site: hold.site }),
        ...(hold.grip === undefined ? {} : { grip: hold.grip }),
        ...(hold.axialRoll === undefined ? {} : { axialRoll: hold.axialRoll }),
      };
      if (hold.use !== undefined) uses[hold.side] = hold.use;
    }
    return {
      holds: taken,
      ...(sites === undefined ? {} : { holdSites: sites }),
      uses,
    };
  };
}
