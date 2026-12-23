import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Tell over an interval whether bodies stay on their contacts. */
export namespace AutoMovieKinematicsMassProof {
  /** What is asked, within one phase. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** The movement of the bodies and of what bears them. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Numbers of the bodies that are borne together. */
    readonly bodies: Int32Array;

    /** Number of the phase. */
    readonly phase: number;

    /** Greatest error of the reserve, metres. */
    readonly tolerance: number;
  }

  /** The reserve over a part of the phase. */
  export interface IReserve {
    /** Seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /** Least reserve in it, metres, negative by what is missing. */
    readonly reserve: number;

    /** Whether the reserve is a bound over the whole interval or read at samples. */
    readonly by: "proof" | "samples";
  }

  /**
   * Bound the reserve against tipping of a movement that already exists.
   *
   * It is the question of the support at one moment, asked over all moments of a
   * phase. A phase with a positive reserve needs no movement of the mass to be
   * found. The parts follow each other without a gap. A phase without a contact is
   * refused, because a flight has no reserve.
   *
   * The cost grows with the pieces of the curves and the corners of the contacts.
   */
  export function prove(props: IProps): IAutoMovieStagingResult<readonly IReserve[]> {
    // @todo Bound the common mass and its acceleration over each piece and compare
    // with what the contacts bear. The movement of a mass is then only solved where
    // the given one would tip over.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsMassProof.prove", props);
  }
}
