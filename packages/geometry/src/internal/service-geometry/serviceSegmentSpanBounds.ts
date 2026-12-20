import type {
  IAutoMoviePropBox,
  IAutoMovieServiceSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Enclose each service span with a radius-padded box in route order. */
export function serviceSegmentSpanBounds(
  segment: IAutoMovieServiceSegment,
): IAutoMoviePropBox[] {
  const spans: IAutoMoviePropBox[] = [];
  const pad: number = segment.radius;
  for (let index: number = 0; index + 1 < segment.route.length; ++index) {
    const one: IAutoMovieVector3 = segment.route[index]!;
    const next: IAutoMovieVector3 = segment.route[index + 1]!;
    spans.push({
      min: {
        x: Math.min(one.x, next.x) - pad,
        y: Math.min(one.y, next.y) - pad,
        z: Math.min(one.z, next.z) - pad,
      },
      max: {
        x: Math.max(one.x, next.x) + pad,
        y: Math.max(one.y, next.y) + pad,
        z: Math.max(one.z, next.z) + pad,
      },
    });
  }
  return spans;
}
