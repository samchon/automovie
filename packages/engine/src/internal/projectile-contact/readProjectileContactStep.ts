import type { IAutoMovieProjectileFirstContact } from "@automovie/interface";

export function readProjectileContactStep(
  span: IAutoMovieProjectileFirstContact.ISpan,
  options: IAutoMovieProjectileFirstContact.IOptions,
  fastest: number,
): number {
  return Math.min(
    span.end - span.start,
    fastest > 0 ? options.thickness / fastest : Infinity,
  );
}
