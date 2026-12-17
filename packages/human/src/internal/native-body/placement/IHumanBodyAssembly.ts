import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import type { IHumanConstructionProfile } from "../../construction-profile/IHumanConstructionProfile";
import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import type { IHumanNeutralAssembly } from "./IHumanNeutralAssembly";
import type { placeHumanAssembly } from "./placeHumanAssembly";

/** One reference body, used for both skeletal edits and posed construction. */
export interface IHumanBodyAssembly {
  /** Includes the buried arm section shared by all poses. */
  readonly neutral: IHumanNeutralAssembly;
  /** Refit displaced ports on first read. The reference pose keeps its authored loops. */
  assemble(
    params: IHumanBodyConstructionParams,
    pose?: Parameters<typeof placeHumanAssembly>[1],
    chain?: readonly IAutoMovieHumanSegmentJoint[],
    profile?: IHumanConstructionProfile,
  ): ReturnType<typeof placeHumanAssembly>;
}
