import type { AutoMovieVector3Tuple, IAutoMovieHumanHeadDome, IAutoMovieHumanHeadDomeHost, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanHeadDomeHost } from "../../../generation/AutoMovieHumanHeadDomeHost";

import { of } from "./of";

export function attempt(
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
    host = parent === undefined ? null : AutoMovieHumanHeadDomeHost.contact(parent, dome);
    const part: IAutoMovieHumanHeadDome.IPart = {
      ...of({ ...dome, ...(host === null ? {} : { host }) }),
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
