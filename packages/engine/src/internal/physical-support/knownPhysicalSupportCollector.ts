import type {
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Whether a witness is already sampled.
 *
 * Equal horizontal witnesses on one carrier share a floor application point.
 */
export function knownPhysicalSupportCollector(
  samples: readonly IAutoMovieCollectPhysicalSupports.IPoint[],
  point: IAutoMovieVector3,
  carrier: string,
): boolean {
  return samples.some(
    (sample: IAutoMovieCollectPhysicalSupports.IPoint): boolean =>
      sample.carrier === carrier &&
      sample.point.x === point.x &&
      sample.point.z === point.z,
  );
}
