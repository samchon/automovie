import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieModelReader,
} from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";

/**
 * Select the joint state that holds for each moved placement, or carrier, at a second.
 *
 * Of several states of one placement the latest that has come holds, and of equal
 * ones the last. A placement whose states are all still to come is left out.
 *
 * @param report Receives invalid paths while preserving the other states.
 * @throws {RangeError} For an invalid path when the caller supplies no reporter.
 */
export function environmentStates<Placement extends IStated>(
  placements: readonly Placement[], states: readonly IAutoMovieCompilerEnvironment.IState[], at: number,
  report?: (index: number, reason: string) => void,
): ReadonlyMap<Placement, IAutoMovieModelReader.IState> {
  const held: Map<Placement, IAutoMovieModelReader.IState> = new Map();
  const since: Map<Placement, number> = new Map();
  const named: IPathTree<string, Placement> = { next: new Map() };
  if (states.length)
    for (const placement of placements)
      pathNode(named, placement.path).value ??= placement;
  for (const [index, { path, state, from = -Infinity }] of states.entries()) {
    const placement: Placement | undefined = pathValue(named, path);
    if (placement === undefined || placement.model === null) {
      const reason = placement === undefined
        ? `Unknown placement ${path.join("/")}` : `Placement ${path.join("/")} has no joints`;
      if (!report) throw new RangeError(reason);
      report(index, reason);
      continue;
    }
    if (from > at || from < (since.get(placement) ?? -Infinity)) continue;
    since.set(placement, from);
    held.set(placement, state);
  }
  return held;
}

/** What a state can name. Its model is null where it has no joints. */
interface IStated {
  readonly path: IAutoMovieEnvironmentAnchor["path"];
  readonly model?: unknown;
}
