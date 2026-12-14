import type { IAutoMovieDesignStamp } from "@automovie/interface";

/*
 * Whether two stamps name the same revision, variant, phase and configuration.
 */
export function sameStamp(
  a: IAutoMovieDesignStamp,
  b: IAutoMovieDesignStamp,
): boolean {
  return (
    a.revision === b.revision &&
    a.variant === b.variant &&
    a.phase === b.phase &&
    a.configuration === b.configuration
  );
}
