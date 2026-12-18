import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanLayer,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareBreath } from "../../../performance-breath/prepareBreath";
import { prepareAffectLayer } from "../affect/prepareAffectLayer";
import type { IFilmLayer } from "./IFilmLayer";

/**
 * Turn a declared layer into the one that lays its tracks.
 *
 * @param layer The declaration.
 * @param instant The film second of a scheduled instant.
 * @returns The layer, or its findings with what remains of it.
 */
export function prepareFilmLayer(
  layer: IAutoMovieMotionHumanLayer,
  instant: (
    time: AutoMovieMotionHumanScheduledInstant,
  ) => IAutoMovieResult<number, IAutoMovieMotionError, null>,
): IAutoMovieResult<IFilmLayer, IAutoMovieMotionError, IFilmLayer | null> {
  switch (layer.type) {
    case "affect":
      return prepareAffectLayer(layer.displays, instant);
    case "breath":
      return prepareBreath(layer);
  }
}
