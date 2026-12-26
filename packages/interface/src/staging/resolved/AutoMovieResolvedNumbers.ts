import type { IAutoMovieStagingAimFrame } from "../goal/IAutoMovieStagingAimFrame";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";

/** A declared form in which every number is a plain one, after its terms were read. */
export type AutoMovieResolvedNumbers<Value> =
  Value extends Exclude<IAutoMovieStagingNumber, number> | IAutoMovieStagingAimFrame.IWinding
    ? number
    : Value extends object
      ? { readonly [Key in keyof Value]: AutoMovieResolvedNumbers<Value[Key]> }
      : Value;
