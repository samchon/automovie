import type {
  IAutoMovieConstraintError,
  IAutoMovieMasterProductionSound,
  IAutoMovieRenderedProductionSound,
  IAutoMovieResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { masterMixedSound } from "./masterMixedSound";

/**
 * Bring a mix to its integrated loudness under its true-peak ceiling.
 *
 * The mix is measured, scaled by the gain that it lacks, limited and measured
 * again. A gain that needs no limiter scales the energies of the one measurement of
 * the mix, so its samples are written once at the end and weighted no second time.
 * `settleMasterGain` corrects the gain by what the limiter took until the master lies within
 * the tolerance of the plan, which one correction usually does. The peaks of the mix are
 * measured once for all gains. A master that the ceiling or silence keeps from its target is
 * given with a finding.
 */
export function masterProductionSound(
  props: IAutoMovieMasterProductionSound.IProps,
  work?: IAutoMovieWorkObserver,
): IAutoMovieResult<IAutoMovieRenderedProductionSound, IAutoMovieConstraintError> {
  return masterMixedSound(
    props.plan,
    props.rendered.pcm,
    props.rendered.loudness,
    work,
  );
}
