import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
} from "@automovie/interface";

import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { preparePlantedHumanStance } from "./preparePlantedHumanStance";

/**
 * Observe the supporting tracks before admitting the planted posture at a key.
 *
 * Windows stay half-open, so at another window's cut its successor owns the
 * second. The act's own `end`, when given, is its terminal second: a track
 * ending there keeps it (`prepareReadsPreparedTrack`), so a key there reads
 * the stance the act ends on, as the act's last key records its left limit
 * (`prepareInfluenceKeyWeight`). None when absent.
 */
export function prepareReadHumanStanceObservation(
  context: IAutoMovieMotionHumanActionContext,
  end?: number,
): (
  t: number,
) => IAutoMovieResult<IAutoMovieMotionHumanPosture, IAutoMovieMotionError, null> {
  const read: ReturnType<typeof prepareHumanBeneathObservation> = prepareHumanBeneathObservation(
    context,
    end,
  );
  const plant: ReturnType<typeof preparePlantedHumanStance> = preparePlantedHumanStance(
    context,
  );
  return (t: number): ReturnType<typeof read> => {
    const observed: ReturnType<typeof read> = read(t);
    if (!observed.success) return observed;
    return withContactWarnings(
      readHumanValidation(
        context,
        (): IAutoMovieMotionHumanPosture => plant(observed.value, t),
        t,
      ),
      observed,
    );
  };
}
