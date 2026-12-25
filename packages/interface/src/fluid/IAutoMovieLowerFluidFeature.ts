import type { IAutoMovieFluidDomain } from "./IAutoMovieFluidDomain";
import type { IAutoMovieFluidFeature } from "./IAutoMovieFluidFeature";

/**
 * Lower one bound fluid feature to its state, surface and drops at a shot
 * second.
 */
export namespace IAutoMovieLowerFluidFeature {
  /**
   * Lower one bound fluid feature to its state, surface and drops at a shot
   * second.
   *
   * A static feature reads step zero and ignores time. A simulated one reads
   * sampleFluidDomain's converted step for the shot second, so the two can
   * intentionally differ.
   *
   * Throws for a feature/domain id mismatch and propagates child failures. The
   * caller must run domain/binding admission, whose documented arithmetic and
   * containment gaps remain; lowering does not revalidate them.
   */
  export interface IProps {
    /** The binding being drawn; its `domain` must name `domain.id`. */
    feature: IAutoMovieFluidFeature;

    /** The fluid domain the feature binds. */
    domain: IAutoMovieFluidDomain;

    /** Shot second to sample; ignored by a `static` feature. */
    time: number;
  }
}
