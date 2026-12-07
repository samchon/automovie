import type {
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ISiteSample } from "./ISiteSample";

/** A function set binding a named support site to its prop frame and travel. */
export interface ISiteReader {
  readonly needsTravel: boolean;
  early(
    time: number,
    frame: IAutoMovieRigidTransform,
    travel: Readonly<Record<string, number>> | undefined,
  ): ISiteSample | undefined;
  material(
    frame: IAutoMovieRigidTransform,
    sites: readonly IAutoMovieAffordance[] | undefined,
  ): ISiteSample;
}
