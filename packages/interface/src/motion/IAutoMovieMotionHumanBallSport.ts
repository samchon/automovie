import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionManner } from "./IAutoMovieMotionManner";

/**
 * Team ball skills. The original dribble, dig, set and throw-in describe
 * implied-ball motion, and the throw-in can release a held ball. The court
 * releases publish the real spherical ball through the common prop flight
 * owner. An independently placed `stageCatch` can take custody at a realized
 * interception, including after a bounce. The high-hand contest and the
 * volleyball stroke variants have their own support and hand timing.
 *
 * The court kinds (`dribbleRelease`, `chestPass`, `bouncePass`, `setShot`,
 * `handballThrow`, `highHandContest`) and the volleyball kinds keep the feet
 * planted, except that a `chestPass` or `bouncePass` may ride a ground-level
 * `walk` or `run` (`over`) and is released in stride: the gait carries the
 * body and the legs, and the pass takes the arms and the head. Every other
 * kind, and a pass over a jump or a raised or moving support, is refused over
 * a carrier, so a planted contest follows a run cut by `until`, or a stand. It
 * is cut by `stand`, `walk` and another `ballSport`, and by a staged catch once
 * the ball has left the hands. A court release needs the held ball in `prop`
 * and a spherical collision shape, and a pass needs `at`. When both hands hold
 * the ball, a chest pass, bounce pass or set shot carries it far enough ahead
 * that its surface clears the trunk, neck and head through the stroke.
 *
 * - Dribble: the knees give a twentieth of the stature (provisional), the palm
 *   faces down at the hand's side ahead of the hip, pushes down a quarter of
 *   the arm and rises again `count` times at 2 bounces a second (provisional).
 * - Dig: in a crouch, both arms reach from the displayed shoulders, nearly
 *   straight, to a platform pointing 40 degrees below the horizontal, the palms
 *   together; the platform lifts 10 degrees at the contact.
 * - Set: in a crouch, both hands stand above the forehead, palms up and forward;
 *   at the contact the legs extend and the hands rise overhead.
 * - Ready: volleyball's ready stance, held `hold` seconds: in a crouch, the
 *   hands open and apart before the waist, each in front of its shoulder, the
 *   palms facing each other and the forearms forward. No hand grips.
 * - Throw-in: both feet stay on the ground (the Laws of the Game), both hands are
 *   drawn behind the head while the trunk arches back about the hips, and they
 *   come over the head and forward as the trunk flexes, along a line rising at
 *   30 degrees, the distance-best release angle (Linthorne and Everett 2006),
 *   to where it meets the arms' reach about the flexed shoulders.
 *
 * The existing implied phrases use a ready position, stroke and return. The
 * court and volleyball variants define support and arm timings for their
 * respective skills.
 */
export namespace IAutoMovieMotionHumanBallSport {
  /** Parameters. */
  export interface IParams {
    /** The skill. */
    kind: IAutoMovieMotionHumanBallSport.Kind;

    /** Dribbling or throwing hand; the performer's dominant hand when absent. */
    hand?: "left" | "right";

    /**
     * Bounces of the implied `dribble` only, a whole number of at least 1; 4
     * when absent, at 2 bounces a second (`ballSport.BOUNCES`, provisional): a
     * 2 s dribble. A `dribbleRelease` pushes the ball once and ignores it.
     */
    count?: number;

    /**
     * Seconds the `ready` stance is held, not negative; 0.6 when absent, as
     * the racket's ready position. Other kinds ignore it.
     */
    hold?: number;

    /** How it is performed. */
    manner?: IAutoMovieMotionManner;

    /**
     * The previously held ball. Optional for throw-in, required for court
     * releases, and unused for an implied skill or a contest.
     */
    prop?: string;

    /**
     * World metres. The throw-in, chest pass, set shot and handball throw aim
     * through this centre. A bounce pass aims at this floor position. A contest
     * uses it as a gaze target.
     */
    at?: IAutoMovieVector3;

    /**
     * Seconds, positive, from the release to the ball passing `at` for a chest
     * pass, a set shot or a handball throw, or to a bounce pass's first impact;
     * each court skill's own provisional time when absent: a chest pass 0.42 s,
     * a bounce pass 0.28 s, a set shot 0.88 s, a handball throw 0.33 s. A
     * `dribbleRelease` and a contest have none.
     */
    flightDuration?: number;

    /**
     * The volleyball stroke's authored palm or forearm surface position, world
     * metres. Omitted to use the stroke's fitted default.
     */
    contactAt?: IAutoMovieVector3;
  }

  /**
   * A basketball dribble over a ground walk or run: the hand that holds the
   * ball pushes it down, the floor bounces it back, and the same hand takes it
   * at the top of its rise beside the hip and pushes again, `count` times,
   * holding it after the last bounce. Each push's velocity is solved from where
   * the hand will take the ball back and the ball's restitution, so nothing of
   * the flight is authored. Enter with the ball in the chosen hand and put the
   * dribble over a ground-level `walk` or `run`. A carrier on a raised or
   * moving support is refused on `over`. The ball must be portable and have a
   * spherical collider and restitution.
   *
   * The performer's skill changes the bounce period, the push duration and
   * where beside the hip the hand places the ball. The seed varies each push's
   * placement within the arm's reach. Repeating the same seeded action
   * preserves each bounce. The plan names `push1`, `release1` and successive
   * pairs through `count`, then `held` when the last rebound has been taken.
   */
  export interface IDribble {
    /**
     * Subject id of the portable spherical court ball, held in `hand` as the
     * dribble enters; it must declare a restitution.
     */
    ball: string;

    /** The dribbling hand; the performer's dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /** How many bounces, a whole number of at least 1; 4 when absent. */
    count?: number;
  }

  /** The supported legacy, court and volleyball phrases. */
  export type Kind =
    | "dribble"
    | "dig"
    | "set"
    | "ready"
    | "throwIn"
    | "dribbleRelease"
    | "chestPass"
    | "bouncePass"
    | "setShot"
    | "handballThrow"
    | "highHandContest"
    | "volleyballServe"
    | "volleyballSpike"
    | "volleyballBlock"
    | "volleyballReceive"
    | "volleyballSet";
}
