import type { IAutoMovieEnvironmentAnchor } from "@automovie/interface";

import { lawLeaders } from "../articulated-rig/lawLeaders";
import type { IEnvironmentState } from "./IEnvironmentState";

/** Collect only the placements that a change to one of the requested paths can move. */
export function poseModelPaths(
  { joints, laws, slides }: IEnvironmentState.IMechanism,
  paths: readonly IAutoMovieEnvironmentAnchor["path"][],
): readonly IAutoMovieEnvironmentAnchor["path"][] {
  if (!laws.length && !slides.length) return paths;
  const active = new Map(paths.map((path) => [JSON.stringify(path), path]));
  const follows = new Map<string, string[]>();
  function connect(from: string, to: string): void {
    const row = follows.get(from);
    if (row) row.push(to);
    else follows.set(from, [to]);
  }
  for (const law of laws) {
    for (const leader of lawLeaders(law)) connect(leader, law.id);
    if (law.reversible) connect(law.id, law.terms[0]!.id);
  }
  const moved = new Set<string>();
  for (const joint of joints)
    if (active.has(JSON.stringify(joint.thing))) moved.add(joint.id);
  for (const id of moved)
    for (const follower of follows.get(id) ?? []) moved.add(follower);
  for (const { id, thing } of joints)
    if (moved.has(id)) active.set(JSON.stringify(thing), thing);
  for (const { id, car } of slides)
    if (moved.has(id)) active.set(JSON.stringify(car), car);
  return [...active.values()];
}
