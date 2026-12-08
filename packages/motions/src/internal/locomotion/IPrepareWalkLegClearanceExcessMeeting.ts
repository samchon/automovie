import type { IPrepareWalkLegClearanceExcessAxis as IAxis } from "./IPrepareWalkLegClearanceExcessAxis";
import type { IWalkLegCapsulesReadable } from "./IWalkLegCapsulesReadable";

/**
 * A segment of one leg near one of the other, with the probes read between
 * them: the first's in the second's where `forward`, the second's in the
 * first's where not.
 */
export interface IPrepareWalkLegClearanceExcessMeeting {
  one: IAxis;
  other: IAxis;
  forward: boolean;
  readable: IWalkLegCapsulesReadable;
}
