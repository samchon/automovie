import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";

/** One selected domain that declares a moving boundary, in the live order. */
export interface ILiveWearableSoftBodySelection<
  Domain extends Pick<IAutoMovieSoftBodyDomain, "id" | "anchors" | "colliders">,
> {
  /** The selected domain. */
  domain: Domain;

  /** The domain's zero-based place in the production-wide live order. */
  subjectIndex: number;

  /** The number of ids in the production-wide live order. */
  maxSubjects: number;
}
