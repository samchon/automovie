import type {
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** One segment, whose shapes stay inside the floor's bounds. */
export interface IPhysicalSimulationFloored {
  rigid: AutoMovieEngineXpbdBody;
  inside: readonly ((pose: IAutoMovieRigidTransform) => boolean)[];
  name: string;
}
