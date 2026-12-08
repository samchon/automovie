import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { Hand } from "../Hand";
import type { Person } from "../Person";

/** The pose and projection demand grouped by one performer. */
export interface IPersonDemand {
  readonly person: Person;
  readonly world: AutoMovieHumanoidBone[];
  carrierBones?: Set<AutoMovieHumanoidBone>;
  pose: boolean;
  posture: boolean;
  all: boolean;
  bones?: AutoMovieHumanoidBone[];
  hands?: readonly Hand[];
  contacts: boolean;
}
