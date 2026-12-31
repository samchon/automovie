import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanHead } from "../profile-loft/face/IHumanHead";
import type { prepareHumanFeatures } from "../profile-loft/face/prepareHumanFeatures";
import type { IHumanTrunk } from "../profile-loft/limb/IHumanTrunk";
import type { IHumanHeadLayoutKey } from "./IHumanHeadLayoutKey";

/** Laid trunk and head shared between jaw hinge derivation and skin construction. */
export interface IHumanHeadLayout {
  readonly features: NonNullable<ReturnType<typeof prepareHumanFeatures>>["reportTo"] | undefined;
  readonly featureNotes: readonly IAutoMovieConstructionDiagnostic[];
  readonly sectionNotes: readonly IAutoMovieConstructionDiagnostic[];
  /** First finding of each trunk selection, in declaration order. */
  readonly sectionStarts: readonly number[];
  readonly trunk: IHumanTrunk;
  readonly trunkNotes: readonly IAutoMovieConstructionDiagnostic[];
  readonly head: IHumanHead;
  readonly headNotes: readonly IAutoMovieConstructionDiagnostic[];
}

export namespace IHumanHeadLayout {
  /** Read or compute the laid trunk and head for one person's shared layout key. */
  export type Read = (input: IHumanHeadLayoutKey) => IHumanHeadLayout;
}
