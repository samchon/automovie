import type { IConstructionSample } from "./IConstructionSample";

/** Independent generating samples and optional body publications, in request order. */
export interface IConstructionQuery {
  readonly samples: readonly IConstructionSample[];
  /** Boundary before display-grid resampling, final mesh, or both. */
  readonly body: readonly ("boundary" | "mesh")[];
  /** Raw emitted rows in request order. A nonempty request needs the final mesh. */
  readonly vertices?: readonly number[];
}
