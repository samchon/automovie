import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyLane,
  IAutoMovieHumanBodyLaw,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanBodyLaneRealize } from "../body-lane/humanBodyLaneRealize";
import type { IHumanBodyGeneration } from "./IHumanBodyGeneration";
import { humanBodyLawCompose } from "./humanBodyLawCompose";

/**
 * Complete the normal calibration by realizing its exact shared source
 * definition.
 */
export function humanBodyLawCalibrate(
  generation: IHumanBodyGeneration,
): IAutoMovieResult<IAutoMovieHumanBodyLaw.IOutput, IAutoMovieGeometryError, null> {
  const authored = humanBodyLawCompose(generation);
  if (!authored.success) return authored;
  const definition = authored.value;
  const { standing, head: headLane, skeleton } = definition;
  const lane: IAutoMovieHumanBodyLane.IOutput =
    humanBodyLaneRealize(definition.lane);
  const value: IAutoMovieHumanBodyLaw.IOutput = {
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
  return { success: true, value };
}
