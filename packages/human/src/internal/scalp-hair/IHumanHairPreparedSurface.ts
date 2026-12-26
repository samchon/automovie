import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairBody } from "../hair-style/IHumanHairBody";
import type { IHumanHairShell } from "./IHumanHairShell";

/**
 * Immutable head and upper-body collision tables shared across cuts on one skin.
 *
 * Prepared once from the temporary cranial ray index, which is released immediately
 * after building the shell and body tables.
 */
export interface IHumanHairPreparedSurface {
  /** Middle of the head, figure metres. */
  readonly centre: AutoMovieVector3Tuple;
  /** Height of the vertex over the middle of the head, metres. */
  readonly height: number;
  /** Height of the neck's base joint, figure metres. */
  readonly neck: number;
  /** Head and ear clearance table. */
  readonly shell: IHumanHairShell;
  /** Upper-body shoulder and torso clearance table. */
  readonly body: IHumanHairBody;
}
