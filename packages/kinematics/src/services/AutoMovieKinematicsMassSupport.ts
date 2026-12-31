import type {
  IAutoMovieResolvedContact,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { measureMassSupport } from "../internal/mass-movement/measureMassSupport";

/** Tell whether contacts can bear a motion, and how they share it. */
export namespace AutoMovieKinematicsMassSupport {
  /** What is asked, at one moment. */
  export interface IProps {
    /** Mass of the bodies with everything they carry, kilograms. */
    readonly mass: number;

    /** Acceleration of free fall in world axes, metres per second squared. */
    readonly gravity: IAutoMovieVector3;

    /** Centre of mass in the world, metres. */
    readonly centre: IAutoMovieVector3;

    /** Its acceleration, metres per second squared. */
    readonly acceleration: IAutoMovieVector3;

    /** Change of the angular momentum about it, newton metres. */
    readonly turning: IAutoMovieVector3;

    /** Sum of the other forces from outside, newtons. */
    readonly force: IAutoMovieVector3;

    /** Sum of their moments about the centre of mass, newton metres. */
    readonly moment: IAutoMovieVector3;

    /** What bears the bodies, on any planes. */
    readonly contacts: readonly IContact[];

    /** Greatest error of the reserve and of the borders, metres. */
    readonly tolerance: number;

    /**
     * Whether the force of each contact is asked. It costs more than the rest.
     */
    readonly loads: boolean;
  }

  /** A contact with what is known of its force at that moment. */
  export interface IContact extends IAutoMovieResolvedContact {
    /** How it slides. Absent, it holds, and friction gives any force up to its limit. */
    readonly slides?: ISlide;

    /** What the axle of a round side passes on. Absent, nothing but friction bounds it. */
    readonly passes?: IPass;
  }

  /** A contact in motion. Its force along the plane is all that friction gives. */
  export interface ISlide {
    /** Unit direction in the world, along the plane and against the slip of the bodies. */
    readonly against: IAutoMovieVector3;

    /** Coefficient of friction in motion. */
    readonly friction: number;
  }

  /** The force on the bodies that an axle can pass on along the plane. */
  export interface IPass {
    /** Unit direction in the world. */
    readonly along: IAutoMovieVector3;

    /** Least force along it, newtons. Minus infinity where nothing bounds it. */
    readonly least: number;

    /** Greatest force along it, newtons. Infinity where nothing bounds it. */
    readonly most: number;
  }

  /** What the contacts do. */
  export interface ISupport {
    /**
     * Metres by which the centre of mass can be moved square to the weight, in
     * the least favourable direction, before the contacts cannot bear it.
     * Negative by the distance that is missing, and minus infinity when no place
     * of the centre would help, because friction or a limit fails.
     */
    readonly reserve: number;

    /** Unit direction in the world in which the reserve is least. */
    readonly toward: IAutoMovieVector3;

    /**
     * The borders of the region over which the contacts can bear the centre of
     * mass at its height, each as a direction square to the weight and the
     * greatest product with it.
     */
    readonly edges: readonly IEdge[];

    /**
     * Force of each contact on the bodies in world axes, newtons, in the order
     * of `contacts`. `null` when it was not asked for, and when they cannot bear
     * the motion.
     */
    readonly loads: readonly ILoad[] | null;

    /** Numbers of the relations whose limit stops a greater reserve. */
    readonly binding: Int32Array;
  }

  /** One border of the region. */
  export interface IEdge {
    /** Unit direction in the world, outward. */
    readonly normal: IAutoMovieVector3;

    /** Greatest product of the centre with `normal`, metres. */
    readonly most: number;
  }

  /** The force of one contact. */
  export interface ILoad {
    /** Newtons on the bodies, world axes. */
    readonly force: IAutoMovieVector3;

    /** Where it acts, metres in the world. */
    readonly point: IAutoMovieVector3;

    /** Newton metres about that point, world axes. */
    readonly moment: IAutoMovieVector3;
  }

  /**
   * Compare a motion with what all its contacts together can bear.
   *
   * It counts every contact whatever plane it lies on, its friction, its
   * greatest load, and pull where a contact can hold. Stated shares and forces
   * are met first. Where forces along the one whole force can bear it, they do, and
   * the shares are those with the least squares. Only where they cannot do contacts
   * push against each other, again with the least squares. So the answer is single
   * and does not depend on the order of the contacts.
   *
   * A contact that slides gives friction against its slip in proportion to its push, neither
   * more nor less. One on a free wheel gives nothing along the way of the wheel but what its
   * axle passes on.
   *
   * A contact without a known friction is refused as `missing`, because nothing
   * could be said about a push across it. Without any contact it is refused too.
   * Contacts that cannot bear the motion are an answer with a negative reserve.
   *
   * A stated share, force or limit is that of the whole contact, whatever outlines it,
   * and a pull too. Where contacts with one of them push against each other, a pyramid of
   * 16 edges inside each friction cone bounds the region. It loses less than
   * 1.93% of the available tangential force between adjacent rays. Borders or loads that a search could
   * not find are `undecided`.
   *
   * It reads one moment and nothing before it. The cost grows with the corners
   * of the contacts.
   */
  export function measure(props: IProps): IAutoMovieStagingResult<ISupport> {
    return measureMassSupport(props);
  }
}
