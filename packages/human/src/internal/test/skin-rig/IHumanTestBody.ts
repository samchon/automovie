import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import type { IHumanLimbForm } from "../../profile-loft/limb/IHumanLimbForm";

/** A drawn body before its parts are joined, in millimetres. */
export interface IHumanTestBody {
  /** The measures that the body was asked for. */
  readonly body: IAutoMovieHumanBodyMeasures;

  readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;

  /** The shoulder line used by the arms when a trunk was drawn. */
  readonly ridge?: IHumanLimbForm.IShoulder;

  readonly sketches: Readonly<Record<string, IHumanSkinSketch>>;

  /** What the body does not reach. */
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
}
