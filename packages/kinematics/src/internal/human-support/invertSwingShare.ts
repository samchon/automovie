import {
  AutoMovieGeometryUnitStepOperations as Unit,
  type AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";

/** The first normalized time at which a rest-to-rest swing has covered a share of its span. */
export function invertSwingShare(
  ratio: number,
  rest?: Sampling.IMinimumJerk,
): number {
  if (ratio > 0 && ratio < 1) {
    if (rest) {
      let lo: number = 0;
      let hi: number = 1;
      for (let k: number = 0; k < 54; ++k) {
        const mid: number = 0.5 * (lo + hi);
        if (rest.share(mid) < ratio) lo = mid;
        else hi = mid;
      }
      return hi;
    }
    let wait: number = 0.5 - Math.sin(Math.asin(1 - 2 * ratio) / 3);
    if (Unit.smoothstep(wait) < ratio) {
      let lo: number = wait;
      let hi: number = Math.min(1, wait + 1e-12);
      while (hi < 1 && Unit.smoothstep(hi) < ratio) hi = Math.min(1, hi * 2);
      for (let k: number = 0; k < 54; ++k) {
        const mid: number = 0.5 * (lo + hi);
        if (Unit.smoothstep(mid) < ratio) lo = mid;
        else hi = mid;
      }
      wait = hi;
    }
    return wait;
  }
  return 0;
}
