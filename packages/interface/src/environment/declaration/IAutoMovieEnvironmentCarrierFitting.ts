import type { IAutoMovieModelDeclaration } from "../../model";
import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";

/** A model on the outer face of the wall at a stop, or at the landing's edge without one. */
export interface IAutoMovieEnvironmentCarrierFitting {
  /** Id, unique at the stop, and none of `landing`, `doors`, `opening` and `approach`. */
  id: string;

  /** The model, its back at the origin and its front along `+Z`. */
  model: IAutoMovieEnvironmentModelSource;

  /** Id of the site or joint at which its anchor lies; the model's origin when absent. */
  site?: string;

  /**
   * Along the edge's `+X` from its middle, metres. Absent, midway between the doors
   * and the end of the casing or of the landing.
   */
  x?: number;

  /** Height above the edge, metres, or a length out of the model's own draw. */
  y: number | Pick<IAutoMovieModelDeclaration.IQuantity, "dimension">;
}
