import {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltSpace,
  IAutoMovieConnectorLanding,
} from "@automovie/interface";

import { EXTERIOR } from "./EXTERIOR";

/*
 * Every space kept visible from `origin`.
 *
 * The portal closure runs over cells only, and containers are added at the end.
 * A storey is not something the camera sees THROUGH, it is something a visible
 * room is INSIDE, so it is a consequence of the closure and never a route
 * through it: making a container a routing node would let sight pass between
 * two sealed rooms merely because they share a floor.
 */
export function reach(
  environment: IAutoMovieBuiltEnvironment,
  origin: string,
): Set<string> {
  const parentOf: Map<string, string | null> = new Map(
    environment.spaces.map(
      (space: IAutoMovieBuiltSpace): [string, string | null] => [
        space.id,
        space.parent,
      ],
    ),
  );
  const edges: Map<string, Set<string>> = new Map<string, Set<string>>();
  function join(from: string, to: string): void {
    const bucket: Set<string> | undefined = edges.get(from);
    if (bucket === undefined) edges.set(from, new Set([to]));
    else bucket.add(to);
  }
  const openBoundaries: Set<string> = new Set(
    environment.openings.map(
      (opening: IAutoMovieBuiltOpening): string => opening.boundary,
    ),
  );
  for (const boundary of environment.boundaries) {
    if (!openBoundaries.has(boundary.id)) continue;
    // A boundary enclosing exactly one space is that space's envelope, so an
    // opening in it is a window or a door onto the outside.
    if (boundary.spaces.length === 1) {
      join(boundary.spaces[0]!, EXTERIOR);
      join(EXTERIOR, boundary.spaces[0]!);
    } else
      for (const from of boundary.spaces)
        for (const to of boundary.spaces) if (from !== to) join(from, to);
  }
  // A connector is a route between every space it stops at, so it is a portal
  // in both directions for sight even when traversal is declared one-way, and
  // between every pair of its stops rather than only its two ends. A lift
  // passing five floors is one shaft, not five relations, and the storeys it
  // serves in between reach the graph through its landings alone: joining ends
  // only would hide exactly the floors the run exists to serve, while the
  // adjacency query beside this one already answers with them.
  for (const connector of environment.connectors) {
    const stops: string[] = [
      connector.from,
      ...(connector.landings ?? []).map(
        (landing: IAutoMovieConnectorLanding): string => landing.space,
      ),
      connector.to,
    ];
    for (const from of stops)
      for (const to of stops) if (from !== to) join(from, to);
  }

  const reachable: Set<string> = new Set<string>();
  const queue: string[] = [];
  function seed(id: string): void {
    if (reachable.has(id)) return;
    reachable.add(id);
    queue.push(id);
  }
  seed(origin);
  for (let head: number = 0; head < queue.length; ++head) {
    const current: string = queue[head]!;
    for (const next of edges.get(current) ?? []) seed(next);
  }
  reachable.delete(EXTERIOR);
  // A container of a visible cell is visible. Hiding the storey that holds a
  // room the camera can see through a stair would delete the floor the shot
  // stands on, which is the opposite of conservative.
  for (const id of [...reachable]) {
    let ancestor: string | null = parentOf.get(id) ?? null;
    while (ancestor !== null && !reachable.has(ancestor)) {
      reachable.add(ancestor);
      ancestor = parentOf.get(ancestor) ?? null;
    }
  }
  return reachable;
}
