import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieModelReader,
} from "@automovie/interface";

/**
 * Select the joint state that holds for each moved placement at a second.
 *
 * Of several states of one placement the latest that has come holds, and of equal
 * ones the last. A placement whose states are all still to come is left out.
 *
 * @throws {RangeError} When a path names no placement, or one without joints.
 */
export function environmentStates(
  placements: readonly Placement[], states: readonly IAutoMovieCompilerEnvironment.IState[], at: number,
): ReadonlyMap<Placement, IAutoMovieModelReader.IState> {
  const held: Map<Placement, IAutoMovieModelReader.IState> = new Map();
  const since: Map<Placement, number> = new Map();
  for (const { path, state, from = -Infinity } of states) {
    const placement: Placement | undefined = placements.find((candidate) =>
      candidate.path.length === path.length && candidate.path.every((name, i) => name === path[i]));
    if (placement === undefined)
      throw new RangeError(`Unknown placement ${path.join("/")}`);
    if (placement.model === null)
      throw new RangeError(`Placement ${path.join("/")} has no joints`);
    if (from > at || from < (since.get(placement) ?? -Infinity)) continue;
    since.set(placement, from);
    held.set(placement, state);
  }
  return held;
}

type Placement = IAutoMovieCompiledEnvironment["placements"][number];
