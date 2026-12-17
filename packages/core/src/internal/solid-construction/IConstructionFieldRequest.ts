import type { AutoMovieCoreMetaball } from "../../geometry/surface/AutoMovieCoreMetaball";
import type { IConstructionFieldFrame } from "./IConstructionFieldFrame";

/** A prepared density and the registration under which its centres were authored. */
export interface IConstructionFieldRequest {
  readonly frame: IConstructionFieldFrame;
  readonly field: AutoMovieCoreMetaball.IPrepared;
  readonly type: "density" | "differential";
}
