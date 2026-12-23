import type { IAutoMovieMotionHumanBody } from "../../body/IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanPosture } from "../../posture/IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanExerciseKey } from "./IAutoMovieMotionHumanExerciseKey";

/**
 * The swimming strokes written as keyed postures on the water plane : the
 * breaststroke, backstroke, butterfly and floating on the back.
 *
 * The hip joints travel half a chest's depth under the declared plane through
 * the stroke's joint-space keys. Surface backstroke and floating use a
 * shallower pin when the mouth needs air. Breaststroke travels face down.
 * Backstroke travels head first with the face up.
 *
 * - Breaststroke: glide (arms ahead, legs long), pull (the arms swept out and
 *   back to the shoulders' line with the head lifted to breathe), recovery (the
 *   hands under the chin, the heels drawn to the seat), kick (the arms shot
 *   ahead as the legs whip out and close). The order and the one breath a
 *   stroke are the stroke's rule (World Aquatics, Swimming Rules, the
 *   breaststroke: one arm stroke and one leg kick a cycle, in that order); the
 *   angles and the times are provisional.
 * - Backstroke: the arms alternate half a cycle apart, each recovering straight
 *   over the water and pulling out to the side and down to the hip, with one
 *   leg beat an arm (provisional; a six-beat kick is not written).
 * - Butterfly: bilateral catch, pull, push and recovery with two simultaneous
 *   leg undulations at the mean V50 cadence of Chollet et al. (2006).
 * - Floating: one posture held, the arms and the legs a little apart.
 *
 * Events: `stroke{i}` at each cycle's start, and `relax`.
 *
 * First pass: no body roll in the backstroke, no glide speed
 * that falls between kicks (the hips travel at a constant speed), no start,
 * turn or finish, and the mouth's clearance for the breaststroke's breath is
 * the key's head lift, not solved against the plane.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanSwimStroke {
  /**
   * The strokes on a body (provisional angles, seconds and speeds). A keyed
   * stroke's name.
   */
  export type Name = "breaststroke" | "backstroke" | "butterfly" | "float";

  /**
   * One stroke: its keys with the seconds taken to reach each from the one
   * before, the first reached from the last, and its speed.
   */
  export interface IStroke {
    /** The keys of one cycle and the seconds to reach each. */
    keys: readonly (readonly [IAutoMovieMotionHumanExerciseKey.IKey, number])[];

    /**
     * The hips' speed, metres a second, along the way the stroke travels
     * (provisional): 0.9 for the breaststroke, 1 for the backstroke, 0 for
     * floating. Butterfly uses the V50 mean, 1.73 m/s (Chollet et al.,
     * 2006, Table 1). Skill does not change it.
     */
    speed: number;

    /**
     * Whether the swimmer lies on the back and so travels head first, the way
     * the back faced.
     */
    supine: boolean;
  }

  /**
   * Plan a keyed stroke using the body's entry, water height, cycle count and
   * tempo. The hip target may be held for an external translation model.
   */
  export interface IPlanProps {
    /** Borrowed swimmer body measurements and constraints. */
    body: IAutoMovieMotionHumanBody;
    /** Posture at the stroke sequence's entry. */
    entry: IAutoMovieMotionHumanPosture;
    /** Named swimming stroke whose arm and leg cycle is planned. */
    stroke: IAutoMovieMotionHumanSwimStroke.Name;
    /** Water-surface height on world +Y, metres. */
    water: number;
    /** Number of stroke cycles in the sequence. */
    cycles: number;
    /** Hold the hip target horizontally while using the same keyed motion. */
    stationary?: boolean;
    /** Stroke-key seconds multiplier. Butterfly admits exactly 1. */
    tempo: number;
  }
}
