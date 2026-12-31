import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

import { placeFinding } from "../finding-placing/placeFinding";
import { influencesOnFlight } from "./influencesOnFlight";
import { prepareForces } from "./prepareForces";

/**
 * Prepare the influences on a body whose flight has no time yet, or answer `null` when there are
 * none.
 *
 * @param props What `influencesOnFlight` asks. Its `tell` takes every finding, also those of a flight under these
 *   influences.
 */
export function forcesOnFlight(
  props: Omit<Parameters<typeof influencesOnFlight>[0], "doubt">,
): AutoMoviePhysicsInfluencePreparing.IReader | null {
  const { timed: { staging }, tell } = props;
  const written: ReturnType<typeof influencesOnFlight> = influencesOnFlight({
    ...props,
    doubt: (statement, finding) => tell(placeFinding(staging, statement, finding)),
  });
  return written === null ? null : prepareForces(written, tell);
}
