import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanLimb } from "../human/body/AutoMovieHumanLimb";

/**
 * A weapon's world-space swept point or capsule path over a film-time interval
 * in seconds. Performance contact evaluation reads its radii and trajectories
 * to determine a strike.
 *
 * @todo Waits for the engine to fit cloth to curves the wearer declares and to
 *   release a body from any attachment. Then those curves, contact sites and
 *   attachments replace this type.
 */
export interface IAutoMovieMotionWeaponPath {
  /** Id, unique within the plan. */
  id: string;

  /** The limb that carries it; frozen at its stop while contacts resolve. */
  limb: AutoMovieHumanLimb;

  /** Radius of the striking sphere, metres; a capsule's radius at `path`. */
  radius: number;

  /**
   * A tapered capsule's radius at `tail`, metres: the capsule narrows (or
   * widens) linearly from `radius` at `path` to this, as a limb's girth changes
   * from one joint to the next. Absent for a sphere and for a capsule of one
   * radius.
   */
  tailRadius?: number;

  /** Film second it becomes live. */
  start: number;

  /** Film second it stops being live. */
  end: number;

  /**
   * The surface's centre on its free path, ignoring its own stop.
   *
   * @param t Film seconds.
   * @returns World metres.
   */
  path(t: number): IAutoMovieVector3;

  /**
   * The other end of a capsule weapon's axis on its free path, when the weapon
   * is a capsule (a forearm, a shin) rather than a sphere: the weapon is every
   * point of the segment from `path` to `tail` within `radius`.
   *
   * @param t Film seconds.
   * @returns World metres.
   */
  tail?(t: number): IAutoMovieVector3;

  /**
   * A certified bound on how fast any point of the weapon's sphere or capsule
   * moves on its free path between two film seconds, read in closed form from
   * the path curves using the derivative's control points of a Bernstein or
   * Hermite segment.
   * The contact scan then skips every second a clear gap rules out, by
   * conservative advancement. A bound some point exceeds lets a contact be
   * missed, so a path states one only where it is certified. Absent, the scan
   * reads the path at every grid second.
   *
   * @param start Film seconds.
   * @param end Later film seconds.
   * @returns Metres per second; zero or more.
   */
  speed?(start: number, end: number): number;

  /**
   * The chain of capsules along one limb this weapon is one of, when it is: the
   * chain's axis ends at a film second and this capsule's place among them, so
   * a reader of several capsules of one chain poses the limb once for a second.
   * Absent for a weapon of its own.
   */
  chain?: IAutoMovieMotionWeaponPath.IChain;
}

/** Contracts supporting IAutoMovieMotionWeaponPath. */
export namespace IAutoMovieMotionWeaponPath {
  /** A limb's capsules read together (`IAutoMovieMotionWeaponPath.chain`). */
  export interface IChain {
    /**
     * The capsules' axis ends at a film second on the free path, one more than
     * the capsules: capsule `i` runs from end `i` to end `i + 1`.
     *
     * @param t Film seconds.
     * @returns World metres.
     */
    ends(t: number): readonly IAutoMovieVector3[];

    /** This capsule's index along the chain. */
    index: number;
  }
}
