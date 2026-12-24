import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { readMassContacts } from "../internal/mass-movement/readMassContacts";
import type { AutoMovieKinematicsMassMovement } from "./AutoMovieKinematicsMassMovement";

/** Turn the relations that bear some bodies into contacts. */
export namespace AutoMovieKinematicsContactReading {
  /** What is asked, within one phase. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /**
     * The movements that are known. What bears the bodies has to be among them, or be
     * fixed. The bodies themselves need not be.
     */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Numbers of the bodies that are borne together. */
    readonly bodies: Int32Array;

    /** Number of the phase. */
    readonly phase: number;

    /** Second in the phase at which the contacts are read. Absent, its begin. */
    readonly second?: number;
  }

  /**
   * Read where and how the bodies are borne.
   *
   * Every relation of the phase between one of the bodies and something else is one
   * contact, in the order of the staging. One between two of the bodies is none, since
   * they are borne as one. Its corners are those of the area in which both surfaces
   * meet, and one point where a side states no surface. The normal points toward the
   * bodies.
   *
   * It is placed from what bears it and from what the relation holds, so it is known
   * before the pose of the bodies is. A direction that the relation leaves open is read
   * from their movement. Friction, the greatest force and the pull come from the
   * relation, then from the sites and their materials. What nobody states stays `null`.
   *
   * Two sides without a flat face, such as solids and edges, meet in the plane that both
   * touch. A bearer that turns is followed by cubics within the staging's tolerance: a
   * point of `at` goes to `attitude * point + place`.
   *
   * Refused as `unsupported` are a load that changes over time and two sides that do not
   * lie on each other. Refused as `conflict` is a frame that bodies of both sides place. A
   * frame whose place or whose rates nobody can tell is refused by the service that was
   * asked for them.
   *
   * Whoever weighs, proves or measures a support asks here, so that all of them press
   * on the same places. A bearer without a movement is refused as `missing`, and so is
   * an open direction of a body without one. The cost is a few steps for each relation
   * of the phase, one cut of two outlines, and a few places of a bearer that turns.
   */
  export function read(
    props: IProps,
  ): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IContact[]> {
    return readMassContacts(props);
  }
}
