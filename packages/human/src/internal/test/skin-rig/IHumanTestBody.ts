import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";

/** A drawn body before its parts are joined, in millimetres. */
export interface IHumanTestBody {
  /** The measures that the body was asked for. */
  readonly body: IAutoMovieHumanBodyMeasures;

  readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;

  readonly sketches: Readonly<Record<string, IHumanSkinSketch>>;

  /** What the body does not reach. */
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
}
