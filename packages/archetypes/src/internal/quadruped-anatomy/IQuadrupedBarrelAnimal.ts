import type { IAutoMovieModelPart } from "@automovie/interface";

import type { IAutoMovieArchetypeRecord } from "../../core/IAutoMovieArchetypeRecord";

/** A quadruped's model as the barrel readers read it. */
export interface IQuadrupedBarrelAnimal {
  /** The producer's archetype name. */
  archetype: string;

  /** What its producer published with it. */
  record?: IAutoMovieArchetypeRecord;

  /** Its parts, at rest or posed. */
  parts: readonly IAutoMovieModelPart[];
}
