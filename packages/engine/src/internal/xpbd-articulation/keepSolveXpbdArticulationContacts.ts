import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/**
 * Select the rows for one solve, renumbering them in their original order.
 */
export function keepSolveXpbdArticulationContacts(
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
