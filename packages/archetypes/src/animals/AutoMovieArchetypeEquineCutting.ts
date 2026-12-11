import type { AutoMovieArchetypeTrajectory } from "../core/AutoMovieArchetypeTrajectory";
import { planEquineCuttingArchetype } from "../internal/equine-body-placement/planEquineCuttingArchetype";
import type { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { prepareArchetypeOperation } from "../internal/seeded-parameters/prepareArchetypeOperation";

/**
 * A cutting horse's trajectory from the cow it works: the horse mirrors the cow's
 * movement along the herd's line after a declared reaction time, holding a
 * declared distance off the cow on the herd's side, so it stays between the cow
 * and the herd.
 */
export namespace AutoMovieArchetypeEquineCutting {
  /** The cutting work's declared values. */
  export interface ICut {
    /** How long after the cow the horse answers it, seconds. */
    reaction: number;
    /** How far the horse holds off the cow toward the herd, metres. */
    offset: number;
    /** The herd's protected line: the world Z the herd stands beyond. */
    herd: number;
  }

  /**
   * Plan the horse's timed marks from the cow's.
   *
   * @param species The horse's species, for its fastest declared gait.
   * @param withers The horse's height at the withers, metres.
   * @param cow The cow's timed marks, in order.
   * @param cut The declared reaction, offset and herd line.
   * @returns The horse's timed marks, for `AutoMovieArchetypeTrajectory.timed`.
   * The failure reports these input findings. For a malformed cut, a cow on the
   *   herd's side of the line, a mirrored speed beyond the fastest gait, or two
   *   reversals closer than the reaction time.
   */
  export function plan(
    species: AutoMovieArchetypeQuadruped.ISpecies,
    withers: number,
    cow: readonly AutoMovieArchetypeTrajectory.ISample[],
    cut: ICut,
  ): AutoMovieArchetype.IAdmission<AutoMovieArchetypeTrajectory.ISample[]> {
    return prepareArchetypeOperation(() => planEquineCuttingArchetype(species, withers, cow, cut));
  }
}
