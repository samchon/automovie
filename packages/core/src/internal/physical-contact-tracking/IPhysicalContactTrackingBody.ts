import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import type { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";
import type { AutoMovieCorePhysicalTracking } from "../../physics/solver/AutoMovieCorePhysicalTracking";
import type { preparePhysicalContactTargetSeed } from "../physical-contact-targets/preparePhysicalContactTargetSeed";

/** One body's readers shared by its ordinary and coupled target tracking. */
export interface IPhysicalContactTrackingBody {
  body: IAutoMoviePhysicalSimulationInput.IBody;
  index: number;
  seed: ReturnType<typeof preparePhysicalContactTargetSeed>;
  sample: ReturnType<typeof AutoMovieCorePhysicalTracking.prepareSampleTarget>;
  supports: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalContactSupportGoals>;
}
