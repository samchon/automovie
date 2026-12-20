import type { IAutoMovieModelDeclaration, IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { MICROPHONE_BANDS } from "./MICROPHONE_BANDS";
import { MICROPHONE_UNITS } from "./MICROPHONE_UNITS";
import { declareHandheldMicrophone } from "./declareHandheldMicrophone";
import { declareMicrophoneStand } from "./declareMicrophoneStand";

/**
 * A microphone: a handheld vocal microphone, or a tripod boom stand that holds
 * one.
 */
export function createMicrophoneArchetype(
  params: AutoMovieArchetypeMicrophone.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrophone.Affordance,
  AutoMovieArchetypeMicrophone.Dimension
> {
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeMicrophone.Dimension> = {
    family: "microphone",
    units: MICROPHONE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          handheld: { bands: MICROPHONE_BANDS.handheld },
          boomStand: { bands: MICROPHONE_BANDS.boomStand },
        },
      },
    },
  };
  return params.kind === "handheld"
    ? declareHandheldMicrophone(params, draw)
    : declareMicrophoneStand(params, draw);
}
