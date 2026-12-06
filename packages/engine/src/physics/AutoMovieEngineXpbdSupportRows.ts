import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareCollectXpbdSupportRows } from "../internal/xpbd-support/prepareCollectXpbdSupportRows";
import { prepareXpbdSupportLevel } from "../internal/xpbd-support/prepareXpbdSupportLevel";
import { dotXpbdSupportRows } from "../internal/xpbd-support/dotXpbdSupportRows";
import { readXpbdSupportImpulse } from "../internal/xpbd-support/readXpbdSupportImpulse";
import { readXpbdSupportTwistCapacity } from "../internal/xpbd-support/readXpbdSupportTwistCapacity";
import { readXpbdSupportVelocity } from "../internal/xpbd-support/readXpbdSupportVelocity";
import { selectIndependentXpbdSupportRows } from "../internal/xpbd-support/selectIndependentXpbdSupportRows";
import { solveXpbdSupportCascade } from "../internal/xpbd-support/solveXpbdSupportCascade";
import { solveXpbdSupportComplementarity } from "../internal/xpbd-support/solveXpbdSupportComplementarity";
import type { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdArticulation } from "./AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";

/**
 * An articulation's support rows and how they read and move the tree.
 *
 * A patch joins when one side is a tree body and the other is not dynamic;
 * its pressed points and those touching within the allowed depth join, as in
 * Catto 2006. Each point gives a normal row; each patch gives two tangential
 * rows at its centroid and, when asked, a torsional row about its normal.
 * The torsional row carries the moment the points' friction gives on their
 * levers, as TSID's `contact-6d.cpp` sums corner moments; it is bounded and
 * never held.
 */
export namespace AutoMovieEngineXpbdSupportRows {
  /**
   * Prepare a collector of a tree's support rows from the step's contacts.
   *
   * @param h The substep, seconds.
   * @param torsion Whether each patch also gives its torsional row.
   * @returns The rows and patches of a tree and the step's contacts, normals
   *   then tangents then the torsional row per patch.
   */
  export function prepareCollect(
    h: number,
    torsion: boolean = false,
  ): (
    tree: AutoMovieEngineXpbdArticulation.ITree,
    patches: AutoMovieEngineXpbdWorld.IPatches,
  ) => AutoMovieEngineXpbdArticulation.ISet {
    return prepareCollectXpbdSupportRows(h, torsion);
  }

  /**
   * Read a row's unit spatial impulse on its body.
   *
   * A force along the direction at the point, or for a torsional row a moment
   * about it.
   *
   * @param row The row.
   * @returns The spatial impulse, moment then force, about the tree origin.
   */
  export function impulse(
    row: Pick<
      AutoMovieEngineXpbdArticulation.IRow,
      "moment" | "direction" | "point"
    >,
  ): number[] {
    return readXpbdSupportImpulse(row);
  }

  /**
   * Read a row's velocity change under a response, along its direction.
   *
   * Linear at the point, or angular for a torsional row.
   *
   * @param row The row.
   * @param response The response.
   * @returns Metres per second, or radians per second for a torsional row.
   */
  export function along(
    row: Pick<
      AutoMovieEngineXpbdArticulation.IRow,
      "state" | "moment" | "direction" | "point"
    >,
    response: AutoMovieEngineXpbdArticulation.IResponse,
  ): number {
    return readXpbdSupportVelocity(row, response);
  }

  /**
   * Measure a patch's torsional capacity per unit friction coefficient.
   *
   * `Σ (|r_i · t1| + |r_i · t2|) N_i`, the most moment about the normal the
   * points' linearized cones give (TSID `contact-6d.cpp`); zero without a
   * loaded lever.
   *
   * @param levers Each pressed point's offset from the centroid, metres.
   * @param tangents The patch's two unit tangents.
   * @param normals Each point's normal impulse, newton seconds; a negative one
   *   counts as none.
   * @returns The capacity, newton metre seconds.
   */
  export function capacity(
    levers: readonly IAutoMovieVector3[],
    tangents: readonly IAutoMovieVector3[],
    normals: readonly number[],
  ): number {
    return readXpbdSupportTwistCapacity(levers, tangents, normals);
  }

  /** What the cascade reads of one support row. */
  export type IRow = Pick<
    AutoMovieEngineXpbdArticulation.IRow,
    "state" | "point" | "direction" | "velocity" | "lower" | "moment"
  >;

  /** What the cascade reads of the support set. */
  export interface ISet {
    /** Every row. */
    rows: readonly IRow[];

    /** Every patch. */
    patches: readonly AutoMovieEngineXpbdArticulation.IPatch[];
  }

  /** One tree's cascade program. */
  export interface IInput {
    /** Each row's velocity change per unit impulse of each unknown. */
    k: readonly number[][];

    /** Each row's velocity change under the motors alone. */
    u: readonly number[];

    /**
     * Each unknown's ground-reaction wrench per unit impulse.
     *
     * Force then moment over the lever, or IHMC's whole-body objective rows.
     */
    columns: readonly number[][];

    /** The ground-reaction wrench the rows should add over the substep. */
    target: readonly number[];

    /** Each wrench row's level-one weight; one each when absent. */
    weights?: readonly number[];

    /** The support rows and patches. */
    set: ISet;

    /** The actuated axes, in the unknowns' order after the rows. */
    actuators: readonly AutoMovieEngineXpbdArticulation.IActuator[];

    /** Level two's posture-rate and root-spin rows after the step. */
    motion: readonly IMotion[];

    /** Groups of normal rows with a bounded summed impulse. */
    bounds?: readonly IBound[];

    /** The previous substep's active sets, rewritten with this one's. */
    warm: IWarm;
  }

  /** A velocity after the step, linear in the unknowns, and its change. */
  export interface IMotion {
    /** The velocity's change per unit impulse of each unknown. */
    weights: readonly number[];

    /** The servo's velocity less the velocity without the unknowns. */
    value: number;
  }

  /** A group of normal rows whose summed added impulse is bounded. */
  export interface IBound {
    /** The rows' indices. */
    rows: readonly number[];

    /**
     * The largest summed impulse they may add, newton seconds.
     *
     * A negative bound takes back part of the contact passes' impulse.
     */
    impulse: number;
  }

  /** The inequalities each level ended active on. */
  export interface IWarm {
    /** Level one's. */
    first: WarmPlace[];

    /** Level two's. */
    second: WarmPlace[];
  }

  /**
   * A warm row's position.
   *
   * The kind selects normals, friction, torsion, actuator caps or grouped
   * bounds; then the owning body or edge, its patch or axis, and the row.
   */
  export type WarmPlace = [
    kind: 0 | 1 | 2 | 3 | 4,
    owner: number,
    group: number,
    row: number,
  ];

  /** One inequality and its identity in the warm start across substeps. */
  export interface IInequality {
    /** Its warm-start identity. */
    place: WarmPlace;

    /** The inequality row. */
    row: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow;
  }

  /**
   * Solve a tree's strict hierarchical inverse-dynamics cascade.
   *
   * After Herzog et al. 2016, eq. 5. Every level shares one feasible set: the
   * independent support rows come to rest, normals stay above their Signorini
   * bounds, each patch's total friction stays in the inscribed pyramid
   * `|t1| + |t2| <= μ (N + Σ λ_n)` with torsion within its levers, joint
   * impulses stay within their directional caps, and bounded groups within
   * their bounds (Sections 2.1, 5.3).
   *
   * - Level one minimizes the task residual `G x - g`, weighted as IHMC's
   *   whole-body objective and regularized by `√ε`.
   * - Level two fixes that optimum and minimizes the motion residual
   *   `W x - w`, a posture task in motion as TSID's `TaskJointPosture`, so
   *   the support's torques come out of the solve.
   * - When level one is infeasible, a level zero first minimizes the unmet
   *   holds' velocity residual (Escande et al. 2014).
   *
   * Each level runs the dual active-set method (Goldfarb and Idnani 1983),
   * warm-started from its previous substep, with the interior-point solver as
   * the cold fallback.
   *
   * @param input The rows, task, actuators, motion rows, bounds and warm start.
   * @param input The rows, the task, the actuators, the motion rows, the bounds
   *   and the warm start.
   * @returns The rows' and joint impulses, or null when even the relaxed holds
   *   leave no feasible point.
   */
  export function cascade(input: IInput): number[] | null {
    return solveXpbdSupportCascade(input);
  }

  /**
   * Prepare one cascade level's solve.
   *
   * The warm active-set solve, else the interior-point solve; the warm keys
   * become the level's active set, or none after the fallback.
   */
  export function prepareLevel(
    bounded: readonly IInequality[],
  ): (
    diagonal: number[],
    linear: number[],
    equalities: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[],
    warm: WarmPlace[],
  ) => number[] | null {
    return prepareXpbdSupportLevel(bounded);
  }

  /**
   * Select the rows whose holds are independent.
   *
   * A row reads its body through `(r × d, d)`, so one patch's rows on a rigid
   * body depend as those functionals do. Gram-Schmidt per patch, normals
   * first, keeps a row leaving more than `√ε` outside the kept ones, so the
   * equality rows stay of full rank.
   */
  export function independent(
    set: AutoMovieEngineXpbdSupportRows.ISet,
  ): number[] {
    return selectIndependentXpbdSupportRows(set);
  }

  /** Dot two equal-length arrays. */
  export function product(a: readonly number[], b: readonly number[]): number {
    return dotXpbdSupportRows(a, b);
  }

  /** One tree's rows. */
  export interface IComplementarityInput {
    /** Each row's velocity change per unit impulse of each row. */
    k: readonly number[][];

    /** Each row's velocity change under the motors alone. */
    u: readonly number[];

    /** The rows and patches. */
    set: AutoMovieEngineXpbdArticulation.ISet;
  }

  /**
   * Solve a tree's support rows without a root task by active set.
   *
   * A complementarity problem (Mirtich 1996, chapter 6), each round one
   * linear system:
   *
   * - A free row holds its velocity, `(K λ + u)_r = 0`.
   * - A normal row below its bound is held there and released when its point
   *   would approach (Signorini).
   * - A patch whose total friction leaves its cone `μ (N + Σ λ_n)` slides
   *   along its direction `d`: `F + λ_t = d μ (N + Σ λ_n)` (Coulomb).
   *
   * A round changing no row's state is the answer. Rounds are bounded by
   * twice the rows; at the bound the last round's solution stands.
   *
   * @param input The rows' coupling matrix, the motors' velocity change at them
   *   and the rows.
   * @returns The rows' impulses, or null when a round's system is singular.
   */
  export function complementarity(
    input: IComplementarityInput,
  ): number[] | null {
    return solveXpbdSupportComplementarity(input);
  }
}
