import type { IAutoMovieHumanBodyLane, IAutoMovieHumanBodyLaw, IAutoMovieHumanParameters } from "@automovie/interface";
import { AutoMovieHumanBodyLane } from "../../../generation/AutoMovieHumanBodyLane";

import { define } from "./define";

export function calibrate(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanBodyLaw.IOutput {
  const definition: IAutoMovieHumanBodyLaw.IDefinition = define(params);
  const { standing, head: headLane, skeleton } = definition;
  const lane: IAutoMovieHumanBodyLane.IOutput =
    AutoMovieHumanBodyLane.realize(definition.lane);
  return {
    body: {
      ...standing,
      chains: lane.chains,
      events: [],
      poles: [],

      // Eye frames and attachments belong to the same generating head.

      // The lane's tree owns its trims; no old aperture assembly survives.
      apertures: [],
      eyes: headLane.eyes,
      head: headLane.landmarks,
      stature: headLane.stature,
      merges: undefined,
      bodies: lane.bodies,
      appendages: undefined,

      // The nail windows named stations of the old digit chains; nail

      // plates on the new digits remain (`log-body.md`).
      nails: undefined,
      diagnostics: [...(standing.diagnostics ?? []), ...lane.diagnostics],
      skeleton,
    },
    vermilion: headLane.vermilion,
  };
}
