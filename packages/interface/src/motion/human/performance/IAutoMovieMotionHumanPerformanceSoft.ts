import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * A performance's soft props: each solved once from the displayed poses of the
 * people who hold it or whose bodies it lies on, at its domain's own fixed
 * step, and read by film seconds.
 *
 * The pass runs after every action is placed. For each step k of the domain's
 * `fixedStepSeconds` from film second 0 to the performance's end, it reads the
 * displayed bones at second k dt and builds that step's boundary: the world
 * point of every moving anchor (an `actor-bone` binding on its person's bone, a
 * `node` binding on a rigid prop of that subject, a `site` binding on the named
 * site of a prop at its joints' values then) and the world segment of
 * every body capsule. A hand's grip on the prop (any grip window or hold on it,
 * as the performance's grips list them) binds the particle nearest the
 * hand's grip socket when the grip closes, read from the solve as it stands
 * then, to that socket for the window, and releases it after, so the particle
 * falls with the velocity the hand gave it. An authored material grip names a
 * physical particle and verifies the closure at its native step before binding
 * it. Two hands on one particle bind it to the hand that closed last, as a rigid
 * prop rides the last grip. Preparation retains every step, reuses settled
 * prefixes and repeats a step when a newly bound grip changes its boundary.
 * Replacing an authored anchor can change the initial state and needs a new
 * prefix.
 *
 * A read at a film second interpolates linearly between the two steps around
 * it, so a seek costs no solve and two frame rates read the same state at a
 * shared second. The coupling is one-way: the cloth never moves the body
 * (tension enters the hand as a load through `load`, read from the compliant
 * solver's multipliers).
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export namespace IAutoMovieMotionHumanPerformanceSoft {
  /** One soft prop solved over the whole performance. */
  export interface ISolved {
    /** The domain's step, seconds. */
    dt: number;

    /**
     * Every step's particle positions, step 0 the rest as boundaried, world
     * metres in lattice or physical vertex order.
     */
    steps: Float64Array[];

    /** Each named boundary cycle in physical vertex order, starting at its marker. */
    rims?: ReadonlyMap<string, readonly number[]>;

    /** The hands that grip the prop or that the domain anchors it to. */
    hands: readonly IAutoMovieMotionHumanPerformanceSoft.IHand[];

    /**
     * Every step's force on each of the hands, in their order, the forces of
     * the particles one hand bears added, newtons, world frame; none for a hand
     * that bears none then, and at a step with no compliant multipliers.
     */
    loads: readonly (IAutoMovieVector3 | undefined)[][];
  }

  /** A person's hand. */
  export interface IHand {
    /** The person. */
    person: string;

    /** The hand. */
    side: "left" | "right";
  }

  /** A particle the domain itself anchors to a person's hand bone. */
  export interface IHandAnchor {
    /** The particle. */
    particle: number;

    /** The person whose hand holds it. */
    person: string;

    /** The hand. */
    side: "left" | "right";
  }
}
