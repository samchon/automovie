import type { IAutoMovieVector3 } from "@automovie/interface";

/** One swept sock face and the limb observations its padded bounds reach. */
export interface ISockFaceScreen {
  /** The face's index in the cloth's triangle list. */
  face: number;

  /** The face's vertices at both cloth samples, passage frame. */
  endpoints: IAutoMovieVector3[];

  /** The endpoints' mean, about which the face is padded. */
  position: IAutoMovieVector3;

  /**
   * The reached pairs by probe index, then by observation in the interval's
   * reading order. An observation indexes the passage's displayed seconds.
   */
  pairs: {
    probe: number;
    observation: number;
  }[];
}
