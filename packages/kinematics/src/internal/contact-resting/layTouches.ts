import type {
  IAutoMovieResolvedReads,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ILeg } from "../leg-solving/ILeg";
import type { ILegRead } from "../leg-solving/ILegRead";
import type { IPasses } from "../leg-solving/IPasses";
import { prepareMomentKey } from "../staging-opening/prepareMomentKey";
import type { IFoundTouch } from "./IFoundTouch";
import type { ITouch } from "./ITouch";
import { appendTouches } from "./appendTouches";

/**
 * Write the touches that were found into the reading of a staging, before its seconds are set.
 *
 * A touch that has happened before the leg has passed with its second, like every moment before it.
 *
 * @returns Without touches the same reading.
 */
export function layTouches(props: ILegRead & {
  readonly passes: Pick<IPasses, "findReads">;
  readonly leg: ILeg;
  readonly touches: readonly IFoundTouch[];
}): IAutoMovieStagingResult<ILaid> {
  const { passes, staging, reads, demand, leg } = props;
  const kept: Pick<ILegRead, "demand"> = demand === undefined ? {} : { demand };
  const { staging: laid, touches, seconds }: ReturnType<typeof appendTouches> = appendTouches(
    staging,
    props.touches,
  );
  if (laid === staging)
    return { success: true, value: { staging, reads, ...kept, leg, touches } };

  const passed: Map<string, number> = new Map(leg.passed);
  // The moments of a touch hang on no other one, so they are named without the declared ones.
  let keyOf: ReturnType<typeof prepareMomentKey> | undefined;
  for (const [index, second] of seconds.entries())
    if (second <= leg.second) {
      keyOf ??= prepareMomentKey({ moments: laid.moments, durations: [] });
      passed.set(keyOf(staging.moments.length + index), second);
    }
  const found: IAutoMovieStagingResult<IAutoMovieResolvedReads> = passes.findReads(
    `${staging.staging.id}/touches`,
    { staging: laid },
  );
  return found.success
    ? {
        success: true,
        value: {
          staging: laid,
          reads: found.value,
          ...kept,
          leg: { ...leg, passed },
          touches,
        },
      }
    : found;
}

/** A reading with what its touches add to it. */
interface ILaid extends ILegRead {
  readonly leg: ILeg;
  readonly touches: readonly ITouch[];
}
