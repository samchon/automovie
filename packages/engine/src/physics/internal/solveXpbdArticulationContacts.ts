import type { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import { readXpbdSupportImpulse } from "../../internal/xpbd-support/readXpbdSupportImpulse";
import { readXpbdSupportVelocity } from "../../internal/xpbd-support/readXpbdSupportVelocity";
import type { AutoMovieEngineXpbdSupportRows } from "../AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";
import { combineXpbdArticulationContactResponse } from "../../internal/xpbd-articulation/combineXpbdArticulationContactResponse";
import { prepareCollectXpbdSupportRows } from "../../internal/xpbd-support/prepareCollectXpbdSupportRows";
import { prepareXpbdArticulationPropagation } from "../../internal/xpbd-articulation/prepareXpbdArticulationPropagation";
import { solveXpbdArticulationTask } from "./solveXpbdArticulationTask";
import { solveXpbdSupportComplementarity } from "../../internal/xpbd-support/solveXpbdSupportComplementarity";

/*
 * The pressed supports of an articulation held inside its motors' solve, by
 * impulse-based articulated contact (Mirtich 1996, "Impulse-based Dynamic
 * Simulation of Rigid Body Systems", chapter 6).
 *
 * The rows are the supports' (`AutoMovieEngineXpbdSupportRows`): a normal row per
 * touching point and two tangential rows per patch. A unit test impulse along
 * every row, propagated through the tree's factor with the motors' damping in
 * it, gives the rows' coupling matrix `K`. A tree with a root task solves the
 * rows and its support chains' joint impulses by the whole-body cascade
 * (`solveXpbdSupportCascade`); any other tree, or one whose cascade has no
 * feasible point, solves `K lambda = -u`, `u` being the motors' velocity change
 * at the rows, as a complementarity problem
 * (`solveXpbdSupportComplementarity`), so the motors move the tree as it is
 * held at its supports instead of as if it floated. Coplanar points make that
 * system rank-deficient, so its diagonal carries a Tikhonov term of `sqrt(eps)`
 * times itself, the float64 scale at which it changes no well-posed solution.
 */
export namespace solveXpbdArticulationContacts {
  /*
   * The motors' response with the tree held at its pressed supports.
   * Parameter h: The substep, seconds.
   * Returns: The combined response, with the impulses to record, of a tree, its
   * factor for this substep, the motors' response as if the tree floated, the
   * step's contacts, the root's momentum task, when the supports should meet
   * one, and the tree's active sets from the previous substep, for the task's
   * cascade; `base` itself, recording nothing, when no support takes part or
   * the rows are singular.
   */
  export function prepareSolve(
    h: number,
  ): (
    tree: AutoMovieEngineXpbdArticulation.ITree,
    factored: AutoMovieEngineXpbdArticulation.IFactor,
    base: AutoMovieEngineXpbdArticulation.IResponse,
    patches: AutoMovieEngineXpbdWorld.IPatches,
    task?: AutoMovieEngineXpbdWorld.IRootTask,
    warm?: AutoMovieEngineXpbdSupportRows.IWarm,
  ) => AutoMovieEngineXpbdArticulation.IHeld {
    const collect: ReturnType<
      typeof prepareCollectXpbdSupportRows
    > = prepareCollectXpbdSupportRows(h);
    const collectTask: ReturnType<
      typeof prepareCollectXpbdSupportRows
    > = prepareCollectXpbdSupportRows(h, true);
    const solveTask: ReturnType<
      typeof solveXpbdArticulationTask.prepareSolveTask
    > = solveXpbdArticulationTask.prepareSolveTask(h);
    return (tree, factored, base, patches, task, warm) => {
      const supports: AutoMovieEngineXpbdArticulation.ISet =
        (task === undefined ? collect : collectTask)(tree, patches);
      if (supports.rows.length === 0) return { response: base, records: [] };
      // Without a feasible cascade this substep, the supports hold the motors'
      // own response, as for a tree without a root task. The task holds only
      // the supports it keeps: a released body's patches are left to the
      // contact passes. Its patches carry their torsional rows, so the ground's
      // moment about the vertical is the task's too.
      const kept = task === undefined
        ? undefined
        : keep(tree, supports, task.released, true);
      if (kept?.rows.length === 0) return { response: base, records: [] };
      const propagate = prepareXpbdArticulationPropagation(
        tree,
        factored,
        false,
      );
      if (task !== undefined) {
        const tasked: AutoMovieEngineXpbdArticulation.IHeld | null =
          solveTask(
            tree,
            factored,
            base,
            kept!,
            task,
            warm ?? { first: [], second: [] },
            propagate,
          );
        if (tasked !== null) return tasked;
      }
      const set: AutoMovieEngineXpbdArticulation.ISet =
        task === undefined ? supports : keep(tree, supports, undefined, false);
      const responses: AutoMovieEngineXpbdArticulation.IResponse[] = set.rows.map(
        (
          row: AutoMovieEngineXpbdArticulation.IRow,
        ): AutoMovieEngineXpbdArticulation.IResponse =>
          propagate({
            state: row.state,
            impulse: readXpbdSupportImpulse(row),
          }),
      );
      const k: number[][] = set.rows.map(
        (row: AutoMovieEngineXpbdArticulation.IRow, r: number): number[] =>
          responses.map(
            (
              response: AutoMovieEngineXpbdArticulation.IResponse,
              s: number,
            ): number => {
              const value: number = readXpbdSupportVelocity(row, response);
              return r === s ? value * (1 + REGULARIZATION) : value;
            },
          ),
      );
      const u: number[] = set.rows.map(
        (row: AutoMovieEngineXpbdArticulation.IRow): number =>
          readXpbdSupportVelocity(row, base),
      );
      const lambda: number[] | null = solveXpbdSupportComplementarity(
        {
          k,
          u,
          set,
        },
      );
      if (lambda === null) return { response: base, records: [] };
      return combineXpbdArticulationContactResponse(
        base,
        responses,
        lambda,
        set,
      );
    };
  }

  /*
   * Select the rows for one solve, renumbering them in their original order.
   */
  function keep(
    tree: AutoMovieEngineXpbdArticulation.ITree,
    set: AutoMovieEngineXpbdArticulation.ISet,
    released: readonly AutoMovieEngineXpbdBody[] | undefined,
    torsionRows: boolean,
  ): AutoMovieEngineXpbdArticulation.ISet {
    if (
      (released === undefined || released.length === 0) &&
      (torsionRows || set.patches.every((patch) => patch.torsion === undefined))
    )
      return set;
    const omitted: boolean[] = [];
    for (const body of released ?? []) {
      const state: number | undefined = tree.places[body.handle];
      if (state !== undefined && tree.states[state]!.body === body)
        omitted[state] = true;
    }
    const kept: AutoMovieEngineXpbdArticulation.ISet = {
      rows: [],
      patches: [],
    };
    for (const patch of set.patches) {
      if (omitted[set.rows[patch.normals[0]!]!.state] === true) continue;
      function copy(r: number): number {
        kept.rows.push(set.rows[r]!);
        return kept.rows.length - 1;
      }
      const { torsion, ...rest }: AutoMovieEngineXpbdArticulation.IPatch =
        patch;
      kept.patches.push({
        ...rest,
        normals: patch.normals.map(copy),
        tangents: patch.tangents.map(copy),
        ...(torsionRows && torsion !== undefined
          ? { torsion: copy(torsion) }
          : {}),
      });
    }
    return kept;
  }

  /*
   * The Tikhonov weight on K's diagonal: the square root of float64's machine
   * epsilon.
   */
  const REGULARIZATION: number = Math.sqrt(Number.EPSILON);
}
