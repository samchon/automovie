import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { prepareActive as humanPropFlightPrepareActive } from "./prepareActive";

/**
 * A prop's world frame at a film second from its latest flight launched at or
 * after `since` (the latest grip's start, which a launch after it ends), or
 * undefined when no such flight has been launched by then.
 * Parameter self: The performance.
 * Parameter subject: The prop.
 * Returns: Of a film second, and of the one before which a launch is
 * overtaken by a later grip, the frame, or undefined.
 */
export function prepareFrame(
  self: IHumanPerformanceState,
  subject: string,
): (t: number, since: number) => IAutoMovieRigidTransform | undefined {
  const active: ReturnType<typeof humanPropFlightPrepareActive> = humanPropFlightPrepareActive(
    self,
    subject,
  );
  return (t: number, since: number): IAutoMovieRigidTransform | undefined =>
    active(t, since)?.frame(t);
}
