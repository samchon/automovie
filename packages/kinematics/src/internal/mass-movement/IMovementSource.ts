import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IRelationSide } from "./IRelationSide";
import type { listContactSpans } from "./listContactSpans";
import type { preparePhasePlacing } from "./preparePhasePlacing";

/** What is known of the bodies in one phase. */
export interface IMovementSource {
  /** The staging that was read. */
  readonly staging: IAutoMovieResolvedStaging;

  /** The same staging without request-local readers, shared by all transported contacts. */
  readonly declared?: () => IAutoMovieResolvedStaging;

  /** Its seconds and its phases. */
  readonly schedule: IAutoMovieResolvedSchedule;

  /** The movements that are known. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /** Number of the phase. */
  readonly phase: number;

  /** Effective limits of the relation whose movement is being read. */
  readonly tolerance?: IAutoMovieTolerance;

  /** The phase's indexed placements, shared by anchors and one-sided fit samples. */
  readonly placingAt?: ReturnType<typeof preparePhasePlacing>;

  /** Earliest placement of each body, shared by all delayed reads of these pieces. */
  readonly firstOf?: (body: number) => number;

  /** One set of movement cuts and joint speed bounds for each fitted frame. */
  readonly spansOf?: (side: IRelationSide) => ReturnType<typeof listContactSpans>;

  /** Weighs the links of each rig once for a reader that asks at many of its seconds. */
  readonly weigh?: AutoMovieKinematicsContactReading.IProps["weigh"];

  /** The relations that carry a body in the phase, for a reader that asks at many of its seconds. */
  readonly carriers?: () => readonly AutoMovieKinematicsFrameReading.IRelation[];

  /** Where each contact of the staging came to rest, for the same reader. */
  readonly resting?: (statement: number, findings: StagedFinding[]) => Float64Array | undefined;
}
