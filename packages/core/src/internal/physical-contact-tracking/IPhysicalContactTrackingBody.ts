import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import type { AutoMovieCorePhysicalTracking } from "../../physics/AutoMovieCorePhysicalTracking";
import type { AutoMovieCorePhysics } from "../../physics/AutoMovieCorePhysics";
import type { preparePhysicalContactTargetSeed } from "../physical-contact-targets/preparePhysicalContactTargetSeed";

/** One body's readers shared by its ordinary and coupled target tracking. */
export interface IPhysicalContactTrackingBody {
  body: IAutoMoviePhysicalSimulationInput.IBody;
  index: number;
  seed: ReturnType<typeof preparePhysicalContactTargetSeed>;
  sample: ReturnType<typeof AutoMovieCorePhysicalTracking.prepareSampleTarget>;
  supports: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalContactSupportGoals>;
}
