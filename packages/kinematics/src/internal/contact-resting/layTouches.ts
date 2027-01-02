import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILeg } from "../leg-solving/ILeg";
import type { ILegRead } from "../leg-solving/ILegRead";
import type { IPasses } from "../leg-solving/IPasses";
import type { IFoundTouch } from "./IFoundTouch";
import type { ITouch } from "./ITouch";

/**
 * Automatic touch-relation insertion is excluded from Kinematics.
 *
 * Preserves the caller's staging, reads, and leg unchanged with zero inserted contact relations.
 */
export function layTouches(props: ILegRead & {
  readonly passes: Pick<IPasses, "findReads">;
  readonly leg: ILeg;
  readonly touches: readonly IFoundTouch[];
}): IAutoMovieStagingResult<ILaid> {
  const { staging, reads, demand, leg } = props;
  const kept: Pick<ILegRead, "demand"> = demand === undefined ? {} : { demand };
  return { success: true, value: { staging, reads, ...kept, leg, touches: [] } };
}

/** A reading with what its touches add to it. */
interface ILaid extends ILegRead {
  readonly leg: ILeg;
  readonly touches: readonly ITouch[];
}
