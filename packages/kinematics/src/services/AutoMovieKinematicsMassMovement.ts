import type {
  AutoMovieStagingRank,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedContact,
  IAutoMovieResolvedMass,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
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
   * A hold between two groups. It passes on what the movement of both asks of it. A push that is
   * stated is no hold but a force that is applied to each of them.
   */
  export interface IHold {
    /** Number of the relation. */
    readonly relation: number;

    /** Number of one group. */
    readonly a: number;

    /** Number of the other group. */
    readonly b: number;

    /** Seconds. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** Bodies whose masses move as one. */
  export interface IGroup {
    /** Numbers of the bodies. */
    readonly bodies: Int32Array;

    /** The phases that it is solved over, in order and without a gap, each with a mass. */
    readonly phases: readonly IPhase[];

    /** Its state at the begin of the first phase. */
    readonly start: IState;

    /** Its state at the end of the last phase, or `null` where it is free. */
    readonly end: IState | null;

    /** Places that are wanted of the centre of mass, in order of time. */
    readonly wishes: readonly IWish[];

    /**
     * Places of the centre of mass that the bodies' own movement gives, over all phases, or
     * absent. The answer is this way where the contacts bear all of it. Else it leans beside it by
     * what they ask for, from some time before they would lose it.
     */
    readonly base?: IAutoMovieStagedCurve;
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
     * known yet. It then counts as 0.
     */
    readonly inner: IAutoMovieStagedCurve | null;

    /**
     * From the root of the body to the centre of mass, metres in the world. Where nothing wants a
     * height of a mass that is borne, the root keeps its own and the centre goes with this one.
     * Absent, the centre itself keeps its height.
     */
    readonly rise?: IAutoMovieStagedCurve;

    /** How far the chains to the contacts let the centre of mass go. Absent, nothing bounds it. */
    readonly reaches?: readonly IReach[];

    /**
     * Ways that contacts without a joint between themselves and the root give the centre of mass, the
     * strongest last. A mass that is borne keeps to them, whatever is wished, and comes to their begin at
     * their place and speed. Out of the air it arrives as it falls, and has their speed right behind that. Absent, none does.
     */
    readonly leads?: readonly ILead[];

    /** Masses that join or leave at the begin of the phase. Absent, none. */
    readonly joins?: readonly IJoin[];

    /** Pushes at the begin of the phase. Absent, none. */
    readonly pushes?: readonly IPush[];
  }

  /** The ball in which one chain to a contact keeps the centre of mass. */
  export interface IReach {
    /** First link on this body's branch from the root. Contacts on one branch share it. */
    readonly branch?: number;

    /** Middle of the ball over the phase, metres in the world: the centre of mass over a chain without length. */
    readonly middle: IAutoMovieStagedCurve;

    /** Its radius, the greatest length of the chain, metres. */
    readonly span: number;

    /** Measured lengths in metres when exactly two rigid links join the endpoints. */
    readonly bars?: readonly [upper: number, lower: number];

    /** Maximum speed of their hinge, degrees per second, when stated. */
    readonly bendSpeed?: number;

    /** Maximum acceleration of their hinge, degrees per second squared, when stated. */
    readonly bendAcceleration?: number;

    /**
     * The least length to which the chain folds, metres, where its first joint is over the last one through
     * the phase. A landing goes no deeper. Absent, nothing says so.
     */
    readonly folded?: number;

    /**
     * Whether the contact fixes the middle to the sides too. Where it does not, it slides along
     * with the mass, and only the height is bounded.
     */
    readonly fixed: boolean;
  }

  /** The way of the centre of mass with which one contact keeps its place, as the root turns over it. */
  export interface ILead {
    /** Metres in the world over the phase. */
    readonly way: IAutoMovieStagedCurve;

    /**
     * Unit directions in the world along which the contact lets the body go, at right angles to each other.
     *
     * @maxItems 2
     */
    readonly open: readonly IAutoMovieVector3[];
  }

  /** A mass that is taken up or let go, with its motion at that second. */
  export interface IJoin {
    /** Kilograms, negative for one that leaves. */
    readonly mass: number;

    /** Its centre in the world, metres. */
    readonly centre: IAutoMovieVector3;

    /** Its velocity, metres per second. */
    readonly velocity: IAutoMovieVector3;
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

    /**
     * Its place and attitude over the phase, relative to `at`, or `null` at rest.
     * Caller-supplied curves define the displacement. When ContactReading retains the original
     * frame, pressure and carry read that frame at the requested side. The fitted rows provide
     * sampling knots and cannot certify rest between them.
     */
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

    /**
     * Additional pressure limits oblique to the independent pose axes. Each bounds
     * the projection of the centre in metres along the original world unit vector.
     * These limits add no pose target or weight.
     */
    readonly transferLimits?: readonly {
      readonly direction: IAutoMovieVector3;
      readonly least: number;
      readonly most: number;
    }[];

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

    /** Permitted projection in metres at a pressure transfer, measured in the declared direction. */
    readonly within?: { readonly least: number; readonly most: number };

    /** Wanted terminal velocity along the same direction, metres per second. Absent, only the place is stated. */
    readonly rate?: number;
  }

  /** The movements that were found. */
  export interface IAnswer {
    /** One for each group, in their order. */
    readonly groups: readonly IMovement[];
  }

  /** The movement of one group. */
  export interface IMovement {
    /**
     * The records in order of time, one or several for each phase. Place and
     * velocity are continuous except where a mass joins, a push acts or it falls on a contact at its root. Empty for a group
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
  }

  /**
   * Find how the common mass moves over all phases.
   *
   * In a flight only weight and what is applied act, so the mass goes along the formula of a fall
   * and its first speed is the one that gets it to where it lands. A contact that slides pushes
   * with its given friction, a round side on an axle with no more than that axle passes on, and a
   * mass that hangs from points above it swings. These too follow from their forces.
   *
   * Over level contacts the load moves between pressure nodes. The mass above each segment
   * follows two exponentials. A missed entry speed or position can require a fit of the
   * pressure nodes within their support limits. The pressure may change sides at a transfer
   * while the centre and its velocity remain continuous. Everywhere else a key
   * stands at each change of what bears the mass, at each wish and at both ends, and cubics that do
   * not run beyond the keys join them.
   *
   * Every group gets a movement, also where its contacts do not bear it. Whether they do is
   * asked of the finished movement, and a flight that misses its end tells by how much. `missed`
   * tells how far each wish was reached. A missed wish is no finding, because the answer states it.
   *
   * A wish along a direction that leans is met by the height and by the level movement
   * together, by the shortest way from where the mass would be without it. What the contacts
   * keep from going aside is left to the height. A group that a hold joins to another one may be
   * wanted outside its own contacts, because the hold gives the rest.
   *
   * Where a contact states the corners that are pressed by habit, the mass stays over them as far
   * as the wishes allow.
   *
   * A group without contacts of its own goes with those that hold it, and its movement loads
   * them. Of two that both have contacts each stands on its own.
   *
   * The record of a time gives the place of the mass and the sum of what bears it there, from the
   * balance itself. A reader takes a force from `load` and never from the second derivative of
   * `centre`. The rate of `inner` enters that balance. Between two seconds both are cubics.
   *
   * Contacts may move and turn. A rotation in the `moves` of a contact turns it about the origin of
   * the world, and the shift follows: a point of `at` goes to `attitude * point + place`.
   *
   * A friction that nobody states counts as one that never slips, which is a warning. So is an axle
   * of unknown strength that has to pass on a force. Where one phase tells what is missed, the
   * `segments` of the finding are `phases` and its number among those of its group.
   *
   * It is computed once for groups that depend on each other. The cost grows with the phases, the
   * wishes and the corners of the contacts, whatever the bodies are.
   *
   * @param work Optional observer of this movement alone, charged before each course, support search and
   *   record. It is not kept and changes no answer. One that throws leaves no answer.
   */
  export function move(
    props: IProps,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieStagingResult<IAnswer, IAnswer> {
    return moveCommonMasses(props, work);
  }
}
