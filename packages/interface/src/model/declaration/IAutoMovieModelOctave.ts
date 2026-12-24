import type { IAutoMovieModelSpaceOctave } from "./IAutoMovieModelSpaceOctave";

/**
 * Distance from the start of an equal-tempered course to one stop, in
 * metres. Uses the same spacing as a repeated course. Step zero is at
 * the start and one octave is halfway along the length.
 */
export interface IAutoMovieModelOctave<
  Dimension extends string = string,
> extends Readonly<IAutoMovieModelSpaceOctave> {
  readonly type: "octave";
  /** Named positive course length in metres. */
  readonly length: Dimension;
  /**
   * Whole steps from the start, independent of the repeat count.
   *
   * @type uint32
   */
  readonly step: number;
}
