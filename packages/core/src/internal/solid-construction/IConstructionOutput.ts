import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IConstructionAnswer } from "./IConstructionAnswer";
import type { IConstructionBoundary } from "./IConstructionBoundary";
import type { readConstructionVertices } from "./readConstructionVertices";

/** Each requested publication retains its own observation time. */
export interface IConstructionOutput {
  /** Generating charts in world millimetres and radians. */
  readonly samples: IConstructionAnswer[];
  /** Detached pre-draw boundary, or null if unrequested. */
  readonly boundary: IConstructionBoundary | null;
  /** Evidence for requested raw mesh rows. Invalid requests refuse independently. */
  readonly vertices?: ReturnType<typeof readConstructionVertices>;
  /** Original publication with ordered diagnostics. Its mesh, if requested, uses metres. */
  readonly realization:
    | IAutoMovieConstructionRealization.IRealization
    | IAutoMovieConstructionRealization.IWithoutSkin
    | null;
}
