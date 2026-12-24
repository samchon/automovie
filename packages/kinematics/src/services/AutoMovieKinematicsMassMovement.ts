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

import { moveCommonMasses } from "../internal/mass-movement/moveCommonMasses";

/** Move the common mass of bodies as weight and contacts allow. */
export namespace AutoMovieKinematicsMassMovement {
  /** What is asked. */
  export interface IProps {
    /** Acceleration of free fall in world axes, metres per second squared. */
    readonly gravity: IAutoMovieVector3;

    /**
     * The masses that depend on each other. A mass that no hold joins to another one
     * is asked alone.
     *
     * @minItems 1
     */
    readonly groups: readonly IGroup[];

    /** What passes a force between two of them. */
    readonly holds: readonly IHold[];

    /** Greatest error of a place, metres. */
    readonly tolerance: number;
  }

  /**
   * A hold between two groups, whose force is unknown. A push that is stated is no
   * hold but a force that is applied to each of them.
   */
  export interface IHold {
    /** Number of the relation. */
    readonly relation: number;

    /** Number of one group. The force of the answer is the one on it. */
    readonly a: number;

    /** Number of the other group, on which the opposite force acts. */
    readonly b: number;

    /** Seconds. At a begin or an end inside the phases its force is 0. */
    readonly interval: IAutoMovieMotionInterval;

    /** Where it is in the world, metres. */
    readonly at: IAutoMovieStagedCurve;

    /** Whether it passes a moment too, or a force alone. */
    readonly turns: boolean;

    /** Greatest force that it bears, newtons, or `null` when none is stated. */
    readonly most: number | null;
  }

  /** Bodies whose masses move as one. */
  export interface IGroup {
    /** Numbers of the bodies. */
    readonly bodies: Int32Array;

    /** The phases that it is solved over, in order and without a gap, each with a mass. */
    readonly phases: readonly IPhase[];

    /** Its state at the begin of the first phase. */
    readonly start: IState;

    /**
     * Its state at the end of the last phase, or `null` where it is free. A free
     * end over contacts is still one from which the mass can come to rest on them.
     */
    readonly end: IState | null;

    /** Places that are wanted of the centre of mass, in order of time. */
    readonly wishes: readonly IWish[];

    /**
     * Places of the centre of mass that the bodies' own movement gives, over all
     * phases, or absent. The answer then departs from it as little as the contacts
     * need, begins and ends on it, and keeps its accelerations.
     */
    readonly base?: IAutoMovieStagedCurve;

    /**
     * Metres and degrees about the vertical by which the last phase lies further
     * than the first one, for a movement that repeats. `start` and `end` then give
     * the first guess alone, and the state at the end is that at the begin moved
     * on. Absent, it does not repeat.
     */
    readonly repeats?: IRepeat;
  }

  /** The step from one pass to the next. */
  export interface IRepeat {
    /** Metres in the world. */
    readonly shift: IAutoMovieVector3;

    /** Degrees about the direction against the weight. */
    readonly turn: number;
  }

  /** One phase with everything that acts in it. */
  export interface IPhase {
    /** Number of the phase. */
    readonly phase: number;

    /** Seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /** Mass of the bodies with everything they carry, kilograms. */
    readonly mass: number;

    /**
     * Mass of a fluid that has to move along with them, as the nine numbers of a
     * symmetric matrix in world axes, kilograms. It resists a change of motion at the
     * centre of mass and has no weight. Absent, none.
     */
    readonly carried?: Float64Array;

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

    /**
     * Least and greatest height of the centre of mass that the chains to the
     * contacts allow, metres in the world, or absent when nothing bounds it.
     */
    readonly heights?: readonly [least: number, most: number];

    /** Masses that join or leave at the begin of the phase. Absent, none. */
    readonly joins?: readonly IJoin[];

    /** Pushes at the begin of the phase. Absent, none. */
    readonly pushes?: readonly IPush[];
  }

  /** A mass that is taken up or let go, with its motion at that second. */
  export interface IJoin {
    /** Kilograms, negative for one that leaves. */
    readonly mass: number;

    /** Its centre in the world, metres. */
    readonly centre: IAutoMovieVector3;

    /** Its velocity, metres per second. */
    readonly velocity: IAutoMovieVector3;

    /**
     * Its acceleration without this mass at that second, metres per second squared:
     * 0 for one that rests on something, that of free fall for one in flight. Its
     * weight passes over from what bore it, and not in one instant.
     */
    readonly acceleration: IAutoMovieVector3;

    /** Its angular momentum about its own centre, kg m squared per second. */
    readonly turning: IAutoMovieVector3;
  }

  /** A push at one second. */
  export interface IPush {
    /** Number of the statement. */
    readonly statement: number;

    /** Newton seconds in world axes. */
    readonly impulse: IAutoMovieVector3;

    /** Where it acts in the world, metres. */
    readonly at: IAutoMovieVector3;
  }

  /** A contact that may itself move. */
  export interface IContact {
    /** The contact at the begin of the phase. */
    readonly at: IAutoMovieResolvedContact;

    /** Its place and attitude over the phase, relative to `at`, or `null` at rest. */
    readonly moves: IAutoMovieResolvedPieces | null;

    /**
     * Its declared load over the phase, where that changes. It is a share or a force in
     * newtons, whichever of both `at` states, and `at` holds its value at the begin.
     * Absent, what `at` states holds throughout.
     */
    readonly load?: IAutoMovieStagedCurve;

    /** The times in which it slides, in their order. In all others it holds. Absent, none. */
    readonly slides?: readonly ISlide[];

    /** What the axle of a round side passes on. Absent, nothing but friction bounds it. */
    readonly passes?: IPass;
  }

  /** A time in which a contact slides. */
  export interface ISlide {
    /** Seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /** Coefficient of friction in motion. */
    readonly friction: number;

    /**
     * Unit direction in the world in which friction pushes the bodies, against their slip.
     * It is written over exactly this time.
     */
    readonly against: IAutoMovieStagedCurve;
  }

  /**
   * The force on the bodies that an axle passes on along the plane, over the phase.
   *
   * Without both bounds its strength is unknown. It then passes on what the movement asks of it,
   * and a warning names the greatest force.
   */
  export interface IPass {
    /** Unit direction in the world. */
    readonly along: IAutoMovieStagedCurve;

    /** Least force along it, newtons, or `null` where nothing bounds it. */
    readonly least: IAutoMovieStagedCurve | null;

    /** Greatest force along it, newtons, or `null` where nothing bounds it. */
    readonly most: IAutoMovieStagedCurve | null;
  }

  /** Something that pushes or turns the bodies. */
  export interface IApplied {
    /** Number of the statement. */
    readonly statement: number;

    /** Newtons in world axes over the phase. */
    readonly force: IAutoMovieStagedCurve;

    /** Newton metres beside those of the force, over the phase, or `null` for none. */
    readonly moment: IAutoMovieStagedCurve | null;

    /**
     * Where the force acts in the world over the phase, metres. Absent, at the
     * centre of mass.
     */
    readonly at?: IAutoMovieStagedCurve;
  }

  /** Place and motion of the common mass. */
  export interface IState {
    /** Centre of mass in the world, metres. */
    readonly centre: IAutoMovieVector3;

    /** Its velocity, metres per second. */
    readonly velocity: IAutoMovieVector3;

    /** Angular momentum about it, kg m squared per second, or `null` when free. */
    readonly turning: IAutoMovieVector3 | null;

    /**
     * Its acceleration, metres per second squared, or `null` when free. A movement
     * that goes on from another one states it, so that the load on the contacts jumps
     * neither in size nor in place.
     */
    readonly acceleration: IAutoMovieVector3 | null;
  }

  /** A place that is wanted at one second. */
  export interface IWish {
    /** Second. */
    readonly second: number;

    /**
     * What is wanted of the centre, along directions at right angles to each other. It is free
     * along all others.
     *
     * @maxItems 3
     */
    readonly along: readonly IAlong[];

    /** Number of the statement that asks for it, or -1 for a base. */
    readonly statement: number;

    /** Its rank, or `null` for a base, which every rank outweighs. */
    readonly rank: AutoMovieStagingRank | null;

    /** Its weight among equals. */
    readonly weight: number;
  }

  /** A place along one direction. */
  export interface IAlong {
    /** Unit direction in the world, level, upright or aslant. */
    readonly direction: IAutoMovieVector3;

    /** Distance from the origin of the world along it, metres. */
    readonly place: number;
  }

  /** The movements that were found. */
  export interface IAnswer {
    /** One for each group, in their order. */
    readonly groups: readonly IMovement[];
  }

  /** The movement of one group. A hold stands among the loads of both. */
  export interface IMovement {
    /**
     * The formulas in order of time, one or several for each phase. Place and
     * velocity are continuous except where a mass joins or a push acts. Empty for a group
     * without a mass or without a phase that has a length.
     */
    readonly masses: readonly IAutoMovieResolvedMass[];

    /** How far each wish was reached, in the order of `wishes`, metres. */
    readonly missed: Float64Array;

    /**
     * Numbers of the relations that stand against each wish that is missed, in the
     * same order. An empty list for a wish that is met.
     */
    readonly held: readonly Int32Array[];

    /**
     * Least reserve against tipping in each phase, metres, negative by what is
     * missing. Infinite in a flight and in a phase without a length.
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
   * It is one closed formula, or a few, for each phase, so its reserve is known
   * between any two seconds.
   *
   * Every group gets a movement, also where none stays within what bounds it. The contacts
   * then bear as if they reached farther by the least that is enough, or a flight misses its
   * end by the least, first the place and then the speed. `missed` tells the size, and the loads
   * hold what the contacts cannot give as a force and a moment beside their own. What is below
   * a hundredth of `tolerance` counts as none. A wish that is missed is no finding, because
   * the answer states it.
   *
   * A wish along a direction that leans is met by the height and by the level movement
   * together, by the shortest way from where the mass would be without it. What the contacts
   * keep from going aside is left to the height.
   *
   * Where a contact states the corners that are pressed by habit, the force stays
   * within them as far as the wishes allow.
   *
   * Groups that hold each other are solved together, with one force of the hold that
   * acts on both. It is the least that lets both stand and do what is wished. So two
   * that can stand alone do not lean on each other, and one that is carried by the
   * other is no other case. A lean is a wish for a place of the mass.
   *
   * Between two seconds a place is exact or a cubic that errs by less than `tolerance`.
   * The loads are written beside it from the balance itself, so a reader takes a force
   * from `loads` and never from the second derivative of `centre`. The rate of `inner`
   * enters the balance here. Who hands it over shifts no press point for it.
   *
   * Contacts may lie on any planes, above, beside and below the mass, move and turn. The
   * force of each stays within its friction, its limits and its pull. A rotation in the
   * `moves` of a contact turns it about the origin of the world, and the shift follows: a
   * point of `at` goes to `attitude * point + place`. Where what bears a mass gives no
   * moment about a point or a line, as under a swing, a free end asks for no rest.
   *
   * While a contact slides its friction is given, so it slows or carries the mass, and the
   * acceleration jumps where the slip begins or ends. Behind the last phase every contact holds.
   * A round side on an axle pushes along its way with no more than that axle passes on.
   *
   * `untested` names what the balance leaves out: an unknown `inner`, a turn about the
   * upright line that nothing gives, and contacts that move against each other or turn,
   * which are read at single seconds. `missed` is a proof that there is no movement within the
   * bounds. `undecided` means that a search ended without a proof either way, and that its
   * last movement is given. A hold acts only while both of its groups have a phase. A
   * friction that nobody states counts as one that never slips, which is a warning. So is an axle
   * of unknown strength that has to pass on a force.
   *
   * Where one phase tells what is missed, the `segments` of the finding are `phases` and its number
   * among those of its group.
   *
   * It is computed once for groups that depend on each other. The unknowns are a few
   * numbers for each phase, whatever the bodies are, so the cost grows with the
   * phases and with the corners of the contacts.
   */
  export function move(
    props: IProps,
  ): IAutoMovieStagingResult<IAnswer, IAnswer> {
    return moveCommonMasses(props);
  }
}
