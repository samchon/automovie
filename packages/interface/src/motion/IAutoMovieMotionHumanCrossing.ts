import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";

/** The parameter types of the Crossing methods. */
/**
 * Crossing a named stage obstruction or the gap between two fixed decks, from a
 * standing or walking entry to a settled exit that the next gait continues.
 * Register `HumanTraversal.crossObstacle` to use it.
 *
 * A low step uses `stepOver` with the lead foot, a vault bears on one palm and
 * the opposite foot on the obstacle's top, and the airborne crossings use the
 * ballistic `jump`. The named props own every dimension: their collision shapes
 * and surface affordances are read in the actor's entry frame, and
 * `crossObstacle` refuses a crossing whose displayed body would enter them.
 */
export namespace IAutoMovieMotionHumanCrossing {
  /**
   * The apex of a crossing flight: the height of the flight above take-off,
   * metres; positive. It is the jump's own `apex`.
   */
  export type ApexMetres = number;

  /** A level top surface of a placed prop. */
  export interface ISurface {
    /** Subject of the fixed support prop. */
    prop: string;

    /** Id of its `surface` affordance, level and square to the path. */
    point: string;
  }

  /** A low obstruction stepped over with planted feet. */
  export interface IStep {
    /** Discriminant: a stepped crossing. */
    kind: "step";

    /** Subject of the fixed, shaped obstacle ahead. */
    obstacle: string;

    /** The foot that crosses first; stepOver's choice when absent. */
    lead?: AutoMovieHumanSide;

    /**
     * The level surface beyond the obstacle both feet land on, such as a
     * bathtub's floor inside its rim; the entry floor's height when absent.
     */
    onto?: ISurface;
  }

  /** A crossing that bears on one palm and the opposite foot on a raised top. */
  export interface IVault {
    /** Discriminant: a hand-supported crossing. */
    kind: "vault";

    /** The raised obstacle's top surface. */
    over: ISurface;

    /** Bearing hand; the opposite foot steps onto the top. Left when absent. */
    hand?: AutoMovieHumanSide;
  }

  /** An airborne crossing over a shaped obstacle to the floor beyond it. */
  export interface IJump {
    /** Discriminant: an airborne crossing of an obstacle. */
    kind: "jump";

    /** Subject of the fixed, shaped obstacle ahead. */
    obstacle: string;

    /** Apex above take-off, metres; the jump's default when absent. */
    apex?: ApexMetres;
  }

  /** An airborne crossing from one fixed top surface to another. */
  export interface IGap {
    /** Discriminant: a gap between two decks. */
    kind: "gap";

    /** The surface both feet bear on at entry. */
    from: ISurface;

    /** The surface to land on. */
    to: ISurface;

    /** Apex above take-off, metres; the jump's default when absent. */
    apex?: ApexMetres;
  }

  /** Parameters: one of the four crossing paths. */
  export type IParams = IStep | IVault | IJump | IGap;
}
