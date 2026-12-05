import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

/**
 * A source's text, as a derivation names what it scales.
 */
export function basis(source: IAutoMovieMotionHumanDefault.ISource): string {
  switch (source.type) {
    case "cited":
      return source.citation;
    case "derived":
      return source.formula;
    case "provisional":
      return `provisional (${source.missing})`;
  }
}
