import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadDomeHost,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadDomeHostContact } from "../head-dome-host/humanHeadDomeHostContact";
import { humanHeadDomeOf } from "./humanHeadDomeOf";

/**
 * Attempt the actual caller once and optionally collect every sibling
 * outcome.
 *
 * @param dome Actual original cap definition, before any parent query.
 * @param parent Actual selected material source, if present.
 * @param point Original source placement anchor, world mm.
 * @param attempts Explicit inspection sink; its composer must reject
 *   aggregate failure.
 * @returns Actual original part, or null only in explicit failure collection
 *   mode.
 * @evidence contracts/common.md#principled-implementation Uses the same attachment and source construction as production and records their real outcomes.
 * @evidence contracts/common.md#clear-and-simple-design One owner supplies both normal throwing and explicit all-caller inspection.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Failed collection emits no substitute view; normal production still throws the original exception.
 * @evidence contracts/common.md#meaningful-documentation A collecting composer must aggregate failures before publishing any result.
 * @evidence contracts/performance.md#efficient-algorithms Each parent-backed attempt performs one original scalar admission, O(n log n) source-site ordering, bounded contact-bracket inversions and fixed-size cap construction; native, scalar and axis owners retain their query costs.
 * @evidence contracts/performance.md#reuse-equivalent-work Inspection reuses the real region's definitions rather than reauthoring fixtures.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Only an explicitly supplied caller-owned inspection array retains outcomes.
 */
export function humanHeadDomeAttempt(
  dome: Omit<IAutoMovieHumanHeadDome.IDome, "host">,
  parent: IAutoMovieViewPart | undefined,
  point: AutoMovieVector3Tuple,
  attempts?: IAutoMovieHumanHeadDome.IAttempt[],
): IAutoMovieHumanHeadDome.IPart | null {
  let host: IAutoMovieHumanHeadDomeHost.IHost | null = null;
  function record(error: string | null): void {
    attempts?.push({
      name: dome.name,
      definition: dome,
      parent: parent?.name ?? null,
      parentSource: parent ?? null,
      domain:
        parent === undefined
          ? null
          : [parent.stations[0]!, parent.stations.at(-1)!],
      base: [...dome.origin],
      point: [...point],
      attachment: host,
      error,
    });
  }
  try {
    host = parent === undefined ? null : humanHeadDomeHostContact(parent, dome);
    const part: IAutoMovieHumanHeadDome.IPart = {
      ...humanHeadDomeOf({ ...dome, ...(host === null ? {} : { host }) }),
      attachment: host,
    };
    record(null);
    return part;
  } catch (error: unknown) {
    if (attempts === undefined) throw error;
    record(
      error instanceof Error ? (error.stack ?? error.message) : String(error),
    );
    return null;
  }
}
