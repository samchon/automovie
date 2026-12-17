import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanLayerAffect,
  IAutoMovieMotionHumanPulses,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitAffectPulses } from "./admitAffectPulses";

/**
 * Admit declared affect before it is laid: the layer of the displays that can
 * be keyed. A display that starts at a film second carries it in its findings.
 *
 * @param layer The declared displays.
 * @returns The layer, or the findings with the layer of the admitted
 *   displays; none when every display is refused.
 */
export function admitAffectLayer(
  layer: IAutoMovieMotionHumanLayerAffect,
): IAutoMovieResult<
  IAutoMovieMotionHumanLayerAffect,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanLayerAffect | null
> {
  const displays: IAutoMovieMotionHumanPulses[] = [];
  const errors: IAutoMovieMotionError[] = [];
  for (const shown of layer.displays) {
    const found: readonly IAutoMovieMotionError[] = admitAffectPulses(shown);
    const time: IAutoMovieMotionHumanPulses["time"] = shown.time;
    if (found.length === 0) displays.push(shown);
    else if (typeof time !== "number") errors.push(...found);
    else
      errors.push(
        ...found.map(
          (error: IAutoMovieMotionError): IAutoMovieMotionError => ({
            ...error,
            location: { ...error.location, filmTime: time },
          }),
        ),
      );
  }
  if (errors.length === 0) return { success: true, value: layer };
  return {
    success: false,
    value: displays.length === 0 ? null : { ...layer, displays },
    errors,
  };
}
