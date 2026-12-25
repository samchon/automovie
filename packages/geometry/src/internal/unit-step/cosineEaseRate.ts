import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";

/** First derivative of `cosineEase`: `0.5 * pi * sin(pi * u)` on `(0, 1)`, zero outside. */
export function cosineEaseRate(u: number): number {
  if (u <= 0 || u >= 1) return 0;
  return 0.5 * Math.PI * sinBinary64(Math.PI * u);
}
