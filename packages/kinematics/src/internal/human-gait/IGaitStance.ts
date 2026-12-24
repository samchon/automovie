import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IGaitRoot } from "./IGaitRoot";

/** A body borne on both feet. */
export interface IGaitStance {
  root: IGaitRoot;

  /** Each sole's frame: origin in its middle, +Y up, +Z toward the toes. */
  feet: Readonly<Record<AutoMovieHumanSide, IAutoMovieRigidTransform>>;
}
