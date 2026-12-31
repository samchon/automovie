import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanStageWitnessOpening } from "./IHumanStageWitnessOpening";
import type { IHumanStageWitnessPart } from "./IHumanStageWitnessPart";
import type { IHumanStageWitnessSection } from "./IHumanStageWitnessSection";

/** Independent physical expectations evaluated across one or more pipeline stages. */
export interface IHumanStageWitnessSpec {
  readonly parts?: readonly IHumanStageWitnessPart[];
  readonly sections?: readonly IHumanStageWitnessSection[];
  readonly openings?: readonly IHumanStageWitnessOpening[];
  /** A named seam must follow a simple path of actual edges on the retained skin. */
  readonly boundaries?: readonly {
    readonly name: string;
    readonly side: "left" | "right" | "midline";
    readonly closed: boolean;
    /** A material rail has one incident face in each direction, even on an open patch. */
    readonly shared?: boolean;
  }[];
  /** Whether to run non-adjacent physical triangle-triangle intersection checks (default true). */
  readonly checkSelfIntersections?: boolean;
  /** Whether to require zero open boundary edges (default true for closed skins). */
  readonly expectClosed?: boolean;
  /** Optional expected Euler characteristic (e.g. `2` for a single genus-0 shell). */
  readonly expectedEuler?: number;
  /** Separate sheets can share the requested Euler sum. Check their count independently. */
  readonly expectedComponents?: number;
  /** Independent positions outside the edited band, in posed metres by physical row. */
  readonly outside?: {
    readonly feature: string;
    readonly points: ReadonlyMap<number, AutoMovieVector3Tuple>;
    readonly tolerance: number;
  };
  /** Independent field at the centroid, or the reference normal of this material face. */
  readonly expectedOutward?: (point: AutoMovieVector3Tuple, face: number) => AutoMovieVector3Tuple | null;
  /** Two sample counts `[coarse, fine]` per full circle for section slope and curvature checks (default `[16, 32]`). */
  readonly profileSampleCounts?: readonly [coarse: number, fine: number];
  /** Maximum allowed vertex-to-surface drift in metres between consecutive retained stages. */
  readonly stageDriftTolerance?: number;
}
