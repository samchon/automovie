import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import type { IPhysicalFloorShape } from "./IPhysicalFloorShape";

/** One segment, whose shapes stay inside the floor's bounds. */
export interface IPhysicalSimulationFloored {
  rigid: AutoMovieCoreXpbdBody;
  shapes: readonly IPhysicalFloorShape[];
  body: string;
  bone: string;
}
