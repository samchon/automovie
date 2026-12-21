import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadDomeHost,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadDomeHostContact } from "../head-dome-host/humanHeadDomeHostContact";
import { humanHeadNoseAlaPart } from "../head-nose-ala/humanHeadNoseAlaPart";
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
 * @param alarRoot Medial pole of a transverse alar section family.
 * @returns Actual original part, or null only in explicit failure collection
 *   mode.
 */
export function humanHeadDomeAttempt(
  dome: Omit<IAutoMovieHumanHeadDome.IDome, "host">,
  parent: IAutoMovieViewPart | undefined,
  point: AutoMovieVector3Tuple,
  attempts?: IAutoMovieHumanHeadDome.IAttempt[],
  alarRoot?: AutoMovieVector3Tuple,
  grooveDepth?: number,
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
      ...(alarRoot === undefined
        ? humanHeadDomeOf({ ...dome, ...(host === null ? {} : { host }) }, grooveDepth)
        : humanHeadNoseAlaPart(dome, alarRoot)),
      attachment: host,
    };
    record(null);
    return part;
  } catch (error: unknown) {
    if (attempts === undefined) throw error;
    record(error instanceof Error ? error.message : String(error));
    return null;
  }
}
