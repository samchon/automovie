import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { constraint } from "./constraint";
import { range } from "./range";

/**
 * A knee, with the turn of the shin about its length.
 *
 * `twist` is the whole turn against the thigh, 0 at a straight knee. A knee bent by 90
 * degrees turns the shin freely by 25 degrees inward and 35 outward of the 14.9
 * inward that come with the bend (`DEFAULT_HUMANOID_TURNS`), by convention. That is
 * 40 inward and 20 outward in all. A straight knee holds the shin.
 */
export const SHIN: IAutoMovieJointConstraint = {
  ...constraint(range(0, 150), null, range(0, 0)),
  twistFlexed: { flexion: 90, min: -40, max: 20 },
};
