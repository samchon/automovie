import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanStageWitnessOpening } from "./IHumanStageWitnessOpening";
import type { IHumanStageWitnessPart } from "./IHumanStageWitnessPart";
import type { IHumanStageWitnessSection } from "./IHumanStageWitnessSection";

/** Independent physical expectations evaluated across one or more pipeline stages. */
export interface IHumanStageWitnessSpec {
  readonly parts?: readonly IHumanStageWitnessPart[];
  readonly sections?: readonly IHumanStageWitnessSection[];
  readonly openings?: readonly IHumanStageWitnessOpening[];
  /** Whether to run non-adjacent physical triangle-triangle intersection checks (default true). */
  readonly checkSelfIntersections?: boolean;
  /** Whether to require zero open boundary edges (default true for closed skins). */
  readonly expectClosed?: boolean;
  /** Optional expected Euler characteristic (e.g. `2` for a single genus-0 shell). */
  readonly expectedEuler?: number;
  /** Optional independent outward normal field to detect reversed faces locally. */
  readonly expectedOutward?: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple | null;
  /** Two sample counts `[coarse, fine]` per full circle for section slope and curvature checks (default `[16, 32]`). */
  readonly profileSampleCounts?: readonly [coarse: number, fine: number];
  /** Maximum allowed vertex-to-surface drift in metres between consecutive retained stages. */
  readonly stageDriftTolerance?: number;
}
