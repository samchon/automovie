import type { AutoMovieArchetypeGarmentClosure } from "./AutoMovieArchetypeGarmentClosure";
import { declareHardware } from "../../internal/primitives/garment-closure/declareHardware";
import { declarePairs } from "../../internal/primitives/garment-closure/declarePairs";

/** Shared declarations for garment fastening composition. */
export namespace AutoMovieArchetypeGarmentFastening {
  /** Fix one hardware solid at a site. */
  export function hardware(params: AutoMovieArchetypeGarmentClosure.IHardware): AutoMovieArchetypeGarmentClosure.IPart {
    return declareHardware(params);
  }

  /** Point pairs constrain the opening. Declare visible cords as strips. */
  export function lacing(params: AutoMovieArchetypeGarmentClosure.ILacing): AutoMovieArchetypeGarmentClosure.IPart {
    return declarePairs(params);
  }
}
