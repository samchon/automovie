import type { IAutoMovieConstructionLocalScaleMinorant } from "../assembly/IAutoMovieConstructionLocalScaleMinorant";

/** The `kind: "minorant"` variant of `Event`. */
export interface IAutoMovieConstructionSplitBandTraceEventMinorant {
  /** Discriminator: the certified uniform attenuation. */
  kind: "minorant";

  /** The attenuation of the last field and its certification. */
  result: IAutoMovieConstructionLocalScaleMinorant.IResult;
}
