import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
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
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeMicrophone.Affordance,
  AutoMovieArchetypeMicrophone.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeMicrophone.Dimension,
    { kind: AutoMovieArchetypeMicrophone.Kind }
  >({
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
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    params.kind === "handheld"
      ? declareHandheldMicrophone(dimensions.value, params.id)
      : declareMicrophoneStand(dimensions.value, params.id),
  );
}
