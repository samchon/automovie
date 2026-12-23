import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingRank,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedContact,
  IAutoMovieResolvedMass,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Move the common mass of bodies as weight and contacts allow. */
export namespace AutoMovieKinematicsMassMovement {
  /** What is asked, for one group of bodies whose masses move together. */
  export interface IProps {
    /** Numbers of the bodies. */
    readonly bodies: Int32Array;

    /** Acceleration of free fall in world axes, metres per second squared. */
    readonly gravity: IAutoMovieVector3;

    /** The phases that it is solved over, in order and without a gap. */
    readonly phases: readonly IPhase[];

    /** Its state at the begin of the first phase. */
    readonly start: IState;

    /** Its state at the end of the last phase, or `null` where it is free. */
    readonly end: IState | null;

    /** Places that are wanted of the centre of mass, in order of time. */
    readonly wishes: readonly IWish[];

    /** Greatest error of a place, metres. */
    readonly tolerance: number;
  }

  /** One phase with everything that acts in it. */
  export interface IPhase {
    /** Number of the phase. */
    readonly phase: number;

    /** Seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /** Mass of the bodies with everything they carry, kilograms. */
    readonly mass: number;

    /** What bears them. An empty list is a flight. */
    readonly contacts: readonly IContact[];

    /** Forces and moments from outside other than weight. */
    readonly applied: readonly IApplied[];

    /**
     * Angular momentum about the centre of mass that the motion of the parts
     * against each other brings, kg m squared per second. `null` when it is not
     * known yet. It then counts as 0 and the answer states so.
     */
    readonly inner: IAutoMovieStagedCurve | null;
  }

  /** A contact that may itself move. */
  export interface IContact {
    /** The contact at the begin of the phase. */
    readonly at: IAutoMovieResolvedContact;

    /** Its place and attitude over the phase, relative to `at`, or `null` at rest. */
    readonly moves: IAutoMovieResolvedPieces | null;
  }

  /** Something that pushes or turns the bodies. */
  export interface IApplied {
    /** Number of the statement. */
    readonly statement: number;

    /** Newtons in world axes over the phase. */
    readonly force: IAutoMovieStagedCurve;

    /** Newton metres about the centre of mass over the phase, or `null` for none. */
    readonly moment: IAutoMovieStagedCurve | null;
  }

  /** Place and motion of the common mass. */
  export interface IState {
    /** Centre of mass in the world, metres. */
    readonly centre: IAutoMovieVector3;

    /** Its velocity, metres per second. */
    readonly velocity: IAutoMovieVector3;

    /** Angular momentum about it, kg m squared per second, or `null` when free. */
    readonly turning: IAutoMovieVector3 | null;
  }

  /** A place that is wanted at one second. */
  export interface IWish {
    /** Second. */
    readonly second: number;

    /** Wanted place, metres. A direction with `null` is free. */
    readonly centre: readonly [x: number | null, y: number | null, z: number | null];

    /** Number of the statement that asks for it, or -1 for a base. */
    readonly statement: number;

    /** Its rank, or `null` for a base, which every rank outweighs. */
    readonly rank: AutoMovieStagingRank | null;

    /** Its weight among equals. */
    readonly weight: number;
  }

  /** The movement that was found. */
  export interface IMovement {
    /** One formula for each phase, continuous in place and velocity. */
    readonly masses: readonly IAutoMovieResolvedMass[];

    /** How far each wish was reached, in the order of `wishes`, metres. */
    readonly missed: Float64Array;

    /**
     * Least reserve against tipping in each phase, metres, negative by what is
     * missing. Infinite in a flight.
     */
    readonly reserves: Float64Array;

    /** What was left out of the balance, by phase, such as an unknown `inner`. */
    readonly untested: readonly IAutoMovieStagingAnswer[];
  }

  /**
   * Find how the common mass moves over all phases together.
   *
   * In a flight only weight and what is applied act. Over contacts the line of
   * the whole force stays inside the region that the contacts can bear, at every
   * second of the phase and by their own motion. Of all movements that do, the
   * one is taken that comes nearest to the wishes in the order of their ranks,
   * and then the one with the least squared acceleration. Place and velocity are
   * continuous where phases meet, and with `turning` the angular momentum too.
   *
   * It is a closed formula for each phase, so its reserve is known between any
   * two seconds. A flight whose ends no weight can join, a phase whose contacts
   * cannot bear the weight, and a mass of 0 are refused with what is missing. A
   * wish that is missed is no refusal.
   *
   * It is computed once for each group. The unknowns are a few numbers for each
   * phase, whatever the bodies are, so the cost grows with the phases and with
   * the corners of the contacts.
   */
  export function move(props: IProps): IAutoMovieStagingResult<IMovement> {
    // @todo State each phase as one formula with few unknown numbers, bind them
    // by the contacts' regions and by continuity, and solve all phases at once.
    // Every body that no path and no holder places needs it for its root, and
    // the balance over several contacts is decided here.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsMassMovement.move", props);
  }
}
