import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import type { AutoMovieEnginePhysicalTracking } from "../../physics/AutoMovieEnginePhysicalTracking";
import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { preparePhysicalContactTargetSeed } from "../physical-contact-targets/preparePhysicalContactTargetSeed";

/** One body's readers shared by its ordinary and coupled target tracking. */
export interface IPhysicalContactTrackingBody {
  body: IAutoMoviePhysicalSimulationInput.IBody;
  index: number;
  seed: ReturnType<typeof preparePhysicalContactTargetSeed>;
  sample: ReturnType<typeof AutoMovieEnginePhysicalTracking.prepareSampleTarget>;
  supports: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalContactSupportGoals>;
}
