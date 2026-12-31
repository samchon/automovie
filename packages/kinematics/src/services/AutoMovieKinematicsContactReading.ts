import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieRigMass,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { prepareContactReader } from "../internal/mass-movement/prepareContactReader";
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

    /** Limit at a placement cut within the phase. Defaults to the phase interior at its ends. */
    readonly side?: AutoMovieCompilerSide;

    /**
     * Whether it is read which contacts slide and what axles pass on. It costs the places of
     * both sides over the phase. Absent, it is.
     */
    readonly slips?: boolean;

    /**
     * Gives the masses of the links of a rig in their order, for a caller that reads several groups
     * or phases of one request. It has to give the same answer for one rig object, and its owner
     * tells which of them are assumed.
     *
     * It is asked only for a rig on whose common mass a frame lies, or whose axle passes a force
     * on. Absent, the read weighs each such rig once and tells what it assumes.
     */
    readonly weigh?: (rig: IAutoMovieResolvedRig) => {
      readonly masses: readonly IAutoMovieRigMass[];
    };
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
   * touch. The relation supplies the tolerances for fitting turns and tracing slip.
   * Each omitted limit comes from the staging. A point of `at` goes to
   * `attitude * point + place` on a rigid bearer.
   *
   * A load that changes is written over the phase. A contact slides where one side passes the
   * other by more than twice the tolerance of a distance, and holds in all other times. An open
   * direction alone says nothing of a slip. The slip is that of the movements that are given, so
   * a body without one yet does not slide, and a caller that finds its movement reads again. A
   * contact that slides goes with the borne side while that lies on the bearing one as a whole,
   * and a round side with the point below its middle.
   *
   * Between two readings the slip is bounded by the rates of both frames, and for a wheel by those
   * of its axle and of its turn about it. A ball over a ball follows the line between both centres.
   * A slide that this bound cannot rule out is told as `undecided`. No bound follows the touch
   * between any other two curved surfaces, nor where several points of a turning side are equally
   * low or a disc lies flat for a while, so such a touch is told as `undecided` too.
   *
   * A round side that turns by a coordinate of its own passes on what the `strength` of that
   * coordinate gives, with the friction of its bearing and what speeds up its turn. Where a
   * statement gives the turn and no strength is known, nothing bounds it.
   *
   * An answer with errors still gives every contact that can be told. Two sides that do not lie on
   * each other are a `conflict`. A separated moving pair keeps a diagnostic point
   * until the outlines meet again and bears no load while apart. A frame placed
   * by bodies on both sides also gives a conflict and bears nothing. A frame whose place nobody can tell gives no
   * contact, and one whose rates have no bound is followed at a fixed fineness, with a warning.
   * A mass that a frame or an axle needs and that its rig does not state is assumed, with one
   * warning for each such body. With `weigh` the owner of that function tells it instead.
   *
   * Whoever weighs, proves or measures a support asks here, so that all of them press
   * on the same places. A bearer without a movement is told as `missing`, and so is
   * an open direction of a body without one. The cost is a few steps for each relation
   * of the phase, one cut of two outlines, and a few places of a bearer that turns.
   */
  export function read(
    props: IProps,
  ): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IContact[], readonly AutoMovieKinematicsMassMovement.IContact[]> {
    return readMassContacts(props);
  }

  /**
   * Prepare one phase reader for repeated contact reads across timestamps of the same phase.
   *
   * The first read prepares the phase. Later reads share its relations and fixed slip samples.
   * A new anchor can change the slip direction. Prepare again for an edited phase.
   */
  export function prepare(
    props: Omit<IProps, "second" | "side">,
  ): (second?: number, side?: AutoMovieCompilerSide) => ReturnType<typeof read> {
    return prepareContactReader(props);
  }
}
