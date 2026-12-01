import type { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";
import {
  readXpbdArticulationContactResponse,
} from "./readXpbdArticulationContactResponse";
import {
  readXpbdArticulationSupportRows,
} from "./readXpbdArticulationSupportRows";
import { solveXpbdArticulationResponse } from "./solveXpbdArticulationResponse";
import { solveXpbdArticulationTask } from "./solveXpbdArticulationTask";
import { AutoMovieEngineXpbdSupportRows } from "../AutoMovieEngineXpbdSupportRows";
import { solveXpbdSupportComplementarityImplementation } from "./solveXpbdSupportComplementarity";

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
   * Parameter tree: The tree.
   * Parameter factored: Its factor for this substep.
   * Parameter base: The motors' response as if the tree floated.
   * Parameter contacts: The step's contacts.
   * Parameter h: The substep, seconds.
   * Parameter task: The root's momentum task, when the supports should meet one.
   * Parameter warm: The tree's active sets from the previous substep, for the
   * task's cascade.
   * Returns: The combined response with the impulses to record; `base` itself,
   * recording nothing, when no support takes part or the rows are singular.
   */
  export function solve(
    tree: AutoMovieEngineXpbdArticulation.ITree,
    factored: AutoMovieEngineXpbdArticulation.IFactor,
    base: AutoMovieEngineXpbdArticulation.IResponse,
    contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
    h: number,
    task?: AutoMovieEngineXpbdWorld.IRootTask,
    warm?: AutoMovieEngineXpbdSupportRows.IWarm,
  ): AutoMovieEngineXpbdArticulation.IHeld {
    const set: AutoMovieEngineXpbdArticulation.ISet = readXpbdArticulationSupportRows.collect(
      tree,
      contacts,
      h,
    );
    if (set.rows.length === 0) return { response: base, records: [] };
    // Without a feasible cascade this substep, the supports hold the motors'
    // own response, as for a tree without a root task. The task holds only
    // the supports it keeps: a released body's patches are left to the
    // contact passes. Its patches carry their torsional rows, so the ground's
    // moment about the vertical is the task's too.
    if (task !== undefined) {
      const kept: AutoMovieEngineXpbdArticulation.ISet = keep(
        tree,
        readXpbdArticulationSupportRows.collect(tree, contacts, h, true),
        task.released,
      );
      if (kept.rows.length === 0) return { response: base, records: [] };
      const tasked: AutoMovieEngineXpbdArticulation.IHeld | null =
        solveXpbdArticulationTask.solveTask(
          tree,
          factored,
          base,
          kept,
          h,
          task,
          warm ?? { first: [], second: [] },
          solveXpbdArticulationResponse.propagate,
        );
      if (tasked !== null) return tasked;
    }
    const responses: AutoMovieEngineXpbdArticulation.IResponse[] = set.rows.map(
      (
        row: AutoMovieEngineXpbdArticulation.IRow,
      ): AutoMovieEngineXpbdArticulation.IResponse =>
        solveXpbdArticulationResponse.propagate(tree, factored, false, {
          state: row.state,
          impulse: AutoMovieEngineXpbdSupportRows.impulse(row),
        }),
    );
    const k: number[][] = set.rows.map(
      (row: AutoMovieEngineXpbdArticulation.IRow, r: number): number[] =>
        responses.map(
          (
            response: AutoMovieEngineXpbdArticulation.IResponse,
            s: number,
          ): number => {
            const value: number = AutoMovieEngineXpbdSupportRows.along(row, response);
            return r === s ? value * (1 + REGULARIZATION) : value;
          },
        ),
    );
    const u: number[] = set.rows.map(
      (row: AutoMovieEngineXpbdArticulation.IRow): number =>
        AutoMovieEngineXpbdSupportRows.along(row, base),
    );
    const lambda: number[] | null = solveXpbdSupportComplementarityImplementation({
      k,
      u,
      set,
    });
    if (lambda === null) return { response: base, records: [] };
    return readXpbdArticulationContactResponse.combine(base, responses, lambda, set);
  }

  /*
   * The set without the patches of released bodies, its rows renumbered in
   * order; the set itself when none is released.
   */
  function keep(
    tree: AutoMovieEngineXpbdArticulation.ITree,
    set: AutoMovieEngineXpbdArticulation.ISet,
    released: readonly AutoMovieEngineXpbdBody[] | undefined,
  ): AutoMovieEngineXpbdArticulation.ISet {
    if (released === undefined || released.length === 0) return set;
    const kept: AutoMovieEngineXpbdArticulation.ISet = {
      rows: [],
      patches: [],
    };
    for (const patch of set.patches) {
      if (released.includes(tree.states[set.rows[patch.normals[0]!]!.state]!.body))
        continue;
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
        ...(torsion !== undefined ? { torsion: copy(torsion) } : {}),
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
