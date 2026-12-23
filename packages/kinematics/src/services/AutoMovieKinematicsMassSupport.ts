import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedContact,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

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
    readonly contacts: readonly IAutoMovieResolvedContact[];
  }

  /** What the contacts do. */
  export interface ISupport {
    /**
     * Metres by which the centre of mass can be moved square to the weight, in
     * the least favourable direction, before the contacts cannot bear it.
     * Negative by the distance that is missing.
     */
    readonly reserve: number;

    /** Unit direction in the world in which the reserve is least. */
    readonly toward: IAutoMovieVector3;

    /**
     * Force of each contact on the bodies in world axes, newtons, in the order
     * of `contacts`. `null` when they cannot bear the motion.
     */
    readonly loads: readonly ILoad[] | null;

    /** Numbers of the relations whose limit stops a greater reserve. */
    readonly binding: Int32Array;
  }

  /** The force of one contact. */
  export interface ILoad {
    /** Newtons on the bodies, world axes. */
    readonly force: IAutoMovieVector3;

    /** Where it acts, metres in the world. */
    readonly point: IAutoMovieVector3;
  }

  /**
   * Compare a motion with what all its contacts together can bear.
   *
   * It counts every contact whatever plane it lies on, its friction, its
   * greatest load, and pull where a contact can hold. Stated shares and forces
   * are met first. Of all remaining ways to share the load, the one with the
   * least squared force is taken, so the answer is single and does not depend on
   * the order of the contacts.
   *
   * A contact without a known friction is refused as `missing`, because nothing
   * could be said about a push across it. Without any contact it is refused too.
   * Contacts that cannot bear the motion are an answer with a negative reserve.
   *
   * It reads one moment and nothing before it. The cost grows with the corners
   * of the contacts.
   */
  export function measure(props: IProps): IAutoMovieStagingResult<ISupport> {
    // @todo State the forces that every corner can give under its friction, find
    // the least favourable direction of the centre and the least squared shares.
    // The measure of support, the load that a relation reports and the strength
    // that joints need are all read from it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsMassSupport.measure", props);
  }
}
