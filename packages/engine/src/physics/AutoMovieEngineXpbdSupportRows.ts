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
 * The support rows of one articulation: which contacts take part, the rows each
 * patch gives, and how a row reads and moves the tree.
 *
 * A patch takes part when one side is a body of the tree and the other is not
 * dynamic (the floor, a kinematic prop), with its points the step pressed
 * (`normalLambda > 0`) and those touching inside the allowed depth, which a
 * sequential-impulse solver's velocity rows also cover (Catto 2006, "Fast and
 * Simple Physics using Sequential Impulses"). Each such point gives a normal
 * row along its push direction; each patch gives two tangential rows at its
 * points' centroid (patch friction) and, when asked, a torsional row, a unit
 * moment about its normal. A sole's friction resists its turning about the
 * normal through the lever of each pressed point, as TSID's six-dimensional
 * contact models a sole by its four corner points, each in its own friction
 * cone, and sums their moments into the contact wrench (`contact-6d.cpp`,
 * `updateForceGeneratorMatrix` and `updateForceInequalityConstraints`); the
 * torsional row carries that moment, bounded by the points' levers and never
 * held, as the patch's turning is the contact passes'
 * (`solveXpbdSupportCascade`).
 */
export namespace AutoMovieEngineXpbdSupportRows {
  /**
   * The tree's pressed and touching supports on non-dynamic bodies, as rows.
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
   * A row's unit spatial impulse on its body: a force along the direction at
   * the point, or a torsional row's moment about the direction.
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
   * A row's velocity change under a response, along its direction: the point's
   * linear change, or a torsional row's angular change about the direction.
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
   * A patch's torsional capacity per unit friction coefficient: each pressed
   * point's normal impulse on its pyramid lever from the centroid, sum_i (|r_i
   * . t1| + |r_i . t2|) N_i, the most moment about the normal its points'
   * linearized cones give (TSID `contact-6d.cpp`); zero for a patch pressed at
   * one point or loaded only where it has no lever.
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

  /**
   * What the cascade reads of one support row.
   */
  export type IRow = Pick<
    AutoMovieEngineXpbdArticulation.IRow,
    "state" | "point" | "direction" | "velocity" | "lower" | "moment"
  >;

  /**
   * What the cascade reads of the support set.
   */
  export interface ISet {
    /**
     * Every row.
     */
    rows: readonly IRow[];

    /**
     * Every patch.
     */
    patches: readonly AutoMovieEngineXpbdArticulation.IPatch[];
  }

  /**
   * One tree's program.
   */
  export interface IInput {
    /**
     * Each support row's velocity change per unit impulse of every unknown,
     * rows then actuators.
     */
    k: readonly number[][];

    /**
     * Each support row's velocity change under the motors without the unknowns.
     */
    u: readonly number[];

    /**
     * Each unknown's ground-reaction wrench per unit impulse, force then moment
     * over the lever, or the rows of IHMC's whole-body objective.
     */
    columns: readonly number[][];

    /**
     * The ground-reaction wrench the rows should add, over the substep.
     */
    target: readonly number[];

    /**
     * Each wrench row's weight in level one, IHMC's command weights; one each
     * when absent.
     */
    weights?: readonly number[];

    /**
     * The support rows and patches.
     */
    set: ISet;

    /**
     * The actuated axes, in the unknowns' order after the rows.
     */
    actuators: readonly AutoMovieEngineXpbdArticulation.IActuator[];

    /**
     * Level two's motion rows: what the posture's rates and the root's spin
     * should be after the step.
     */
    motion: readonly IMotion[];

    /**
     * Groups of normal rows whose summed impulse is bounded; none when absent.
     */
    bounds?: readonly IBound[];

    /**
     * The tree's active sets from the previous substep, rewritten with this
     * one's.
     */
    warm: IWarm;
  }

  /**
   * One motion row: a velocity after the step, linear in the unknowns, and the
   * change in it the row asks of them.
   */
  export interface IMotion {
    /**
     * The velocity's change per unit impulse of every unknown, rows then
     * actuators.
     */
    weights: readonly number[];

    /**
     * The change asked: the servo's velocity less the velocity without the
     * unknowns, per second.
     */
    value: number;
  }

  /**
   * A group of normal rows whose summed added impulse is bounded.
   */
  export interface IBound {
    /**
     * The rows' indices.
     */
    rows: readonly number[];

    /**
     * The largest summed impulse they may add, newton seconds; negative takes
     * back part of the contact passes'.
     */
    impulse: number;
  }

  /**
   * The inequalities each level ended active on.
   */
  export interface IWarm {
    /**
     * Level one's.
     */
    first: WarmPlace[];

    /**
     * Level two's.
     */
    second: WarmPlace[];
  }

  /**
   * A warm row's position. The first index selects normals, friction,
   * torsion, actuator caps or grouped bounds in that order. The following
   * indices select the owning body or edge, its patch or axis, and the row.
   */
  export type WarmPlace = [
    kind: 0 | 1 | 2 | 3 | 4,
    owner: number,
    group: number,
    row: number,
  ];

  /** One inequality and its identity in the warm start across substeps. */
  export interface IInequality {
    place: WarmPlace;
    row: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow;
  }

  /**
   * The strict cascade of hierarchical inverse dynamics (Herzog, Rotella,
   * Mason, Grimminger, Schaal and Righetti 2016, eq. 5) over one tree's support
   * rows and actuated axes, each level one quadratic program over the same
   * feasible set: the support rows bring their contacts to rest, the row's
   * velocity after the step zero as in sticking contact (Mirtich 1996), through
   * the independent ones, a normal row's impulse stays at or above its
   * Signorini bound, each patch's whole friction, the contact passes' plus the
   * rows', stays inside the inscribed pyramid `|t1| + |t2| <= mu (N + sum
   * lambda_n)` the wrench allocation uses, a patch's torsional moment within
   * its points' friction on their levers, every joint impulse within its
   * motor's cap on its own direction (Herzog et al. 2016, Section 2.1), and
   * each bounded group's summed normal impulse within its bound, the ramp a
   * leaving contact's force follows to zero (Section 5.3).
   *
   * - Level one minimizes the task's residual `e = G x - g`, regularized by
   *   `sqrt(eps)` as the allocation is, each row by its weight when the task is
   *   IHMC's weighted objective: develop
   *   `InverseDynamicsOptimizationControlModule` adds the centre-of-pressure
   *   inputs (l.422-424) and the momentum rate command (l.620-625) to one
   *   program as weighted objectives.
   * - Level two fixes that residual at its optimum and minimizes the motion rows'
   *   residual `m = W x - w`: the posture's joint rates and the root's spin
   *   after the step against what their servos ask, a task in motion, as
   *   whole-body controllers rank posture (Herzog et al. 2016; TSID's
   *   `TaskJointPosture`), the joint impulses left free within their caps so
   *   the torques the support needs come out of the solve. A torque-space
   *   posture, the motors' own impulses as targets, lets every wrench change
   *   bend the stance unopposed.
   * - When level one has no feasible point, the holds that cannot be met within
   *   the caps and cones are kept as nearly as they can: a level zero minimizes
   *   their velocity residual, fixed below the wrench and the motion, so every
   *   level stays feasible (hierarchical least squares; Escande, Mansard and
   *   Wieber 2014) and the support never falls back to a solve without its
   *   task.
   *
   * Every objective is diagonal and positive, a fixed residual's weight
   * changing nothing. Each level is solved by the dual active-set method
   * (Goldfarb and Idnani 1983, `solveXpbdDualActiveSet`), warm-started from the
   * active set the same level ended with on the previous substep, as whole-body
   * controllers solve their per-cycle programs; the engine's interior-point
   * solver is the cold fallback when the active-set solve reports no solution.
   *
   * @param input The rows, the task, the actuators, the motion rows, the bounds
   *   and the warm start.
   * @returns The rows' and joint impulses, or null when even the relaxed holds
   *   leave no feasible point.
   */
  export function cascade(input: IInput): number[] | null {
    return solveXpbdSupportCascade(input);
  }

  /**
   * One level: the warm active-set solve, else the interior-point solve; the
   * warm keys become the level's active set, or none after the fallback.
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
   * The rows whose holds are independent. A row reads its body's velocity
   * change through its own unit impulse, `(r x d, d)`, so the rows of one patch
   * on one rigid body are dependent exactly when those functionals are: four
   * coplanar points span three. Gram-Schmidt over each patch's functionals,
   * normals first, keeps a row whose functional leaves more than `sqrt(eps)` of
   * itself outside the ones kept; the others hold with them, and leaving them
   * out keeps the program's equality rows of full rank.
   */
  export function independent(
    set: AutoMovieEngineXpbdSupportRows.ISet,
  ): number[] {
    return selectIndependentXpbdSupportRows(set);
  }

  /** The dot product of two equal-length arrays. */
  export function product(a: readonly number[], b: readonly number[]): number {
    return dotXpbdSupportRows(a, b);
  }

  /**
   * One tree's rows.
   */
  export interface IComplementarityInput {
    /**
     * Each row's velocity change per unit impulse of every row.
     */
    k: readonly number[][];

    /**
     * Each row's velocity change under the motors alone.
     */
    u: readonly number[];

    /**
     * The rows and patches.
     */
    set: AutoMovieEngineXpbdArticulation.ISet;
  }

  /**
   * The support rows of a tree without a root task, solved as a complementarity
   * problem by active set (Mirtich 1996, "Impulse-based Dynamic Simulation of
   * Rigid Body Systems", chapter 6), every condition inside the one linear
   * system of each round:
   *
   * - A free row holds its velocity: `(K lambda + u)_r = 0`;
   * - A normal row below its bound is held at it, `lambda_r = lower_r`, and
   *   released again when, held, its point would approach (`(K lambda + u)_r <
   *   0`), the Signorini complementarity;
   * - A patch whose total friction, the contact passes' `F` plus the rows'
   *   `lambda_t`, leaves its cone `mu (N + sum lambda_n)` slides along the
   *   direction `d` the total left in: `F + lambda_t = d mu (N + sum
   *   lambda_n)`, linear in the patch's normal impulses (Coulomb's law, sliding
   *   branch, on the substep's whole friction).
   *
   * A round that changes no row's state is the answer. Every change holds or
   * releases one normal or starts one patch sliding, so the rounds are bounded
   * by twice the rows; the last round's solution stands if the bound is
   * reached.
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
