import type { ISoundSubjectSample as internalISoundSubjectSample } from "../internal/spatial-sound/ISoundSubjectSample";
import { prepareSampleSoundSubject as internalPrepareSampleSoundSubject } from "../internal/spatial-sound/prepareSampleSoundSubject";

/** Shared spatial sound operations. */
export namespace AutoMovieFilmSpatialSoundOperations {
  export type ISoundSubjectSample = internalISoundSubjectSample;
  export const prepareSampleSoundSubject = internalPrepareSampleSoundSubject;
}
