import type { IAutoMovieSetPieceSupport } from "@automovie/interface";

import { SURFACE_EDGE_TOLERANCE } from "../world-surface-height/SURFACE_EDGE_TOLERANCE";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentGround } from "./environmentGround";

export function environmentReport(state: IEnvironmentState): IAutoMovieSetPieceSupport[] {
  const spaces: Set<string> = new Set(state.layout.spaces.map((space) => space.id));
  const sample = environmentGround(state.patches, spaces);
  return state.layout.placements.map(({ id, bounds, model }): IAutoMovieSetPieceSupport => {
    if (!model) return { node: id, status: "declared", support: null, gap: null };
    const mount = state.mounts.find((m) => m.node === id);
    if (mount) return { node: id, status: "wall-borne", support: mount.wall, gap: 0 };
    if (state.props.some((p) => p.node === id && p.placement))
      return { node: id, status: "declared", support: null, gap: null };
    if (!bounds) return { node: id, status: "unresolved", support: null, gap: null };
    const x: number = bounds.min.x / 2 + bounds.max.x / 2;
    const z: number = bounds.min.z / 2 + bounds.max.z / 2;
    let gap: number | null = null;
    let support: string | null = null;
    for (const spaceId of spaces) {
      const hit = sample({ spaceId, x, z });
      if (!hit || state.patches.some((p) => p.support.surfaceId === hit.surfaceId && p.support.entryId === id)) continue;
      const delta: number = bounds.min.y - hit.height;
      if (gap === null || Math.abs(delta) < Math.abs(gap)) {
        gap = delta;
        support = hit.surfaceId;
      }
    }
    return { node: id, gap, support, status: gap === null ? "unresolved" :
      Math.abs(gap) <= SURFACE_EDGE_TOLERANCE ? "resting" : gap > 0 ? "floating" : "sunk" };
  });
}
