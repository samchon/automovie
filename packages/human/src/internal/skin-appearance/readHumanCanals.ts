import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";
import { HUMAN_CANAL_OWNERS } from "../skin-rig/HUMAN_CANAL_OWNERS";

/** Use the exposed cut at a shared rail while leaving its attachment chart intact. */
export function readHumanCanals({
  coordinates, owners, surfaceNet,
}: {
  coordinates: ArrayLike<number>;
  owners: readonly string[];
  surfaceNet?: IHumanSurfaceNet;
}): Int32Array | undefined {
  const active = owners.map((name) => HUMAN_CANAL_OWNERS.has(name));
  if (!active.includes(true)) return undefined;
  const canals = Int32Array.from({ length: coordinates.length / 3 }, (_, v) => {
    const owner = coordinates[3 * v]!;
    return active[owner] ? owner : -1;
  });
  for (const { owner, edges, occurrence } of surfaceNet?.cuts ?? []) {
    if (!occurrence || !active[owner]) continue;
    for (const v of edges) if (canals[v] === -1) canals[v] = owner;
  }
  return canals;
}
