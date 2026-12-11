import type {
  IAutoMovieRecoveryObservationAnchor,
  IAutoMovieRecoveryObservationProvenance,
  IAutoMovieRecoveryTransportedObservationRow,
} from "..";
import type { IAutoMovieResult } from "../core/IAutoMovieResult";
import type { IAutoMovieRecoveryError } from "../validation/IAutoMovieRecoveryError";

/** Closed admitted or refused outcomes of geometric observation-chart transport. */
export type IAutoMovieRecoveryObservationTransport =
  | IAutoMovieResult.ISuccess<IAutoMovieRecoveryObservationTransport.ITransported, IAutoMovieRecoveryError>
  | IAutoMovieResult.IFailure<IAutoMovieRecoveryObservationTransport.IUntransported, IAutoMovieRecoveryError>;

/** Chart transport data for the admitted and refused cases. */
export namespace IAutoMovieRecoveryObservationTransport {
  /** Admitted identity-ordered geometric transport. */
  export interface ITransported {
    /** Output row in the retained canonical phase. */
    row: IAutoMovieRecoveryTransportedObservationRow;

    /** Unique identities anchoring incoming phase to current point ordinals. */
    persistentAnchors: IAutoMovieRecoveryObservationAnchor[];

    /** Current input traversal relative to output order, forward or reversed. */
    direction: 1 | -1;

    /** Whether a point interpolated along an edge supplies the canonical seam. */
    virtualSeam: boolean;

    /** Same-order origin of every output row point. */
    provenance: IAutoMovieRecoveryObservationProvenance[];

    /** Number of points in the original current input cycle. */
    originalObservationCount: number;

    /** Whether the output retains every original current-cycle point. */
    originalPointsRetained: boolean;

    /** Geometric anchor ordering does not establish material motion. */
    materialCorrespondenceQualified: false;

    /** This operation observes no longitudinal source guide. */
    sourceGuideQualified: false;
  }

  /** A refusal leaves the source path with its caller. */
  export interface IUntransported {
    /** The original observations remain with the caller. */
    originalPathRetainedByCaller: true;
  }
}
