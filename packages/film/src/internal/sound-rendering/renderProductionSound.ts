import type {
  IAutoMovieConstraintError,
  IAutoMovieRenderProductionSound,
  IAutoMovieRenderedProductionSound,
  IAutoMovieResult,
} from "@automovie/interface";

import { analyzeProductionSound } from "../sound-limiting/analyzeProductionSound";
import { mixProductionSound } from "./mixProductionSound";

/**
 * Mix a sound plan.
 *
 * A value that cannot be mixed is left out or replaced and named by a finding, and all the
 * rest is heard. A recording without a sample counts as one that is absent.
 */
export function renderProductionSound(
  props: IAutoMovieRenderProductionSound.IProps,
): IAutoMovieResult<IAutoMovieRenderedProductionSound, IAutoMovieConstraintError> {
  const mixed = mixProductionSound(props);
  const { plan, clock, pcm, loudness } = mixed.value;
  const value: IAutoMovieRenderedProductionSound = {
    pcm,
    analysis: analyzeProductionSound(plan, pcm, clock),
    loudness,
  };
  const advice = mixed.warnings === undefined ? {} : { warnings: mixed.warnings };
  return mixed.success
    ? { success: true, value, ...advice }
    : { success: false, value, errors: mixed.errors, ...advice };
}
