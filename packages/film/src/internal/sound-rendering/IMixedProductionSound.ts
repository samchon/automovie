import type {
  IAutoMovieProductionSoundPlan,
  IAutoMovieRenderedProductionSound,
} from "@automovie/interface";

import type { ISoundSampleClock } from "./ISoundSampleClock";

/** Mixed production sound before loudness and alignment analysis. */
export interface IMixedProductionSound {
  readonly plan: IAutoMovieProductionSoundPlan;
  readonly clock: ISoundSampleClock;
  readonly pcm: Float32Array<ArrayBuffer>;
  readonly loudness: IAutoMovieRenderedProductionSound["loudness"];
}
