import type { IAutoMovieResolvedBones } from "@automovie/interface";

import type { IHumanMaterialContactPair } from "./IHumanMaterialContactPair";

/** The two material points and clearance at a certified resting pose. */
export type StationaryMaterial = (
  first: IAutoMovieResolvedBones,
  second: IAutoMovieResolvedBones,
) => IHumanMaterialContactPair | undefined;
