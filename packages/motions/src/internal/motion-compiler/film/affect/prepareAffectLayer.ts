import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanAffect,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../../../action-preparation/prepareHumanPart";
import type { IFilmLayer } from "../layers/IFilmLayer";
import { prepareAffectDisplay } from "./prepareAffectDisplay";

/**
 * Prepare shown affect as one additive layer over the head and trunk.
 *
 * Limb goals are solved after the trunk, so contacts and held objects stay
 * where they are. A refused display leaves the others in place.
 *
 * @param displays The displays.
 * @param instant The film second of a scheduled instant.
 * @returns The layer, or the findings with the layer of the other displays.
 */
export function prepareAffectLayer(
  displays: readonly IAutoMovieMotionHumanAffect.IDisplay[],
  instant: (
    time: AutoMovieMotionHumanScheduledInstant,
  ) => IAutoMovieResult<number, IAutoMovieMotionError, null>,
): IAutoMovieResult<IFilmLayer, IAutoMovieMotionError, IFilmLayer | null> {
  const tracks: IAutoMovieMotionHumanPreparedJoint[] = [];
  const errors: IAutoMovieMotionError[] = [];
  for (const shown of displays) {
    const start: ReturnType<typeof instant> = instant(shown.time);
    if (!start.success) {
      errors.push(...start.errors);
      continue;
    }
    const prepared: ReturnType<typeof prepareAffectDisplay> =
      prepareAffectDisplay(shown, start.value);
    if (prepared.success) tracks.push(...prepared.value);
    else errors.push(...prepared.errors);
  }
  if (errors.length !== 0 && tracks.length === 0)
    return { success: false, value: null, errors };
  const value: IFilmLayer = {
    name: "affect",
    channels: ["head", "trunk"],
    prepare: (): IAutoMovieMotionHumanPreparedPart =>
      prepareHumanPart({ tracks }),
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
