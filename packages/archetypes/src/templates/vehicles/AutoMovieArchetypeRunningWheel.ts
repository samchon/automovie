import type { AutoMovieArchetypeWheelModule } from "./AutoMovieArchetypeWheelModule";
import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareTyrePart } from "../../internal/templates/transport/part-templates/declareTyrePart";
import { declareWheelHubPart } from "../../internal/templates/transport/part-templates/declareWheelHubPart";
import { declareSpokedRingPart } from "../../internal/templates/transport/part-templates/declareSpokedRingPart";

/** Shared declarations for running wheel composition. */
export namespace AutoMovieArchetypeRunningWheel {
  /** Declare a detachable tyre with a `mark` on its rolling circle, midway across the tread. */
  export function tyre(params?: AutoMovieArchetypeWheelModule.ITyreParams): IAutoMoviePartLeaf {
    return declareTyrePart(params);
  }

  /** Declare a rotating steel hub assembly with carrier base, rotating flange and centering pilot. */
  export function hub(params?: AutoMovieArchetypeWheelModule.IHubParams): IAutoMoviePartAssembly {
    return declareWheelHubPart(params);
  }

  /**
   * Declare shared ring-and-spoke geometry with keyed spoke copies and no rolling band.
   *
   * The rim's `mark` lies on the rolling circle for a cart wheel mounted with `compose`.
   * Mount on a bounded hinge for a helm.
   */
  export function spokedRing(
    params?: AutoMovieArchetypeWheelModule.ISpokedRingParams,
  ): IAutoMoviePartAssembly {
    return declareSpokedRingPart(params);
  }
}
