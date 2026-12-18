import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBreath,
  IAutoMovieMotionHumanLayerBreath,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareBreath } from "../../../performance-breath/prepareBreath";
import { admitExertion } from "../../../performance-breath/prepare-breath/admitExertion";

/**
 * Admit declared breathing before it is laid: the layer of the admitted bouts,
 * as the breathing law reads them.
 *
 * @param options The resting rate and the bouts.
 * @returns The layer, or the findings with the layer of the admitted bouts;
 *   none for a refused rate or when no bout is admitted.
 */
export function admitBreathLayer(
  options: IAutoMovieMotionHumanBreath.IOptions,
): IAutoMovieResult<
  IAutoMovieMotionHumanLayerBreath,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanLayerBreath | null
> {
  const admitted: ReturnType<typeof prepareBreath> = prepareBreath(options);
  if (admitted.success)
    return { success: true, value: { ...options, type: "breath" } };
  if (admitted.value === null)
    return { success: false, value: null, errors: admitted.errors };
  const exertion: IAutoMovieMotionHumanBreath.IExertion[] = (
    options.exertion ?? []
  ).filter(
    (bout: IAutoMovieMotionHumanBreath.IExertion): boolean =>
      admitExertion([bout]).success,
  );
  return {
    success: false,
    value: { ...options, exertion, type: "breath" },
    errors: admitted.errors,
  };
}
