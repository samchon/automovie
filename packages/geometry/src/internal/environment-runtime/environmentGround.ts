import type {
  IAutoMovieEnvironmentGround, IAutoMovieHeightRule, IAutoMovieVector3,
} from "@automovie/interface";

import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import type { IEnvironmentState } from "./IEnvironmentState";

// O3DE TerrainSystem.cpp:583-613. Select the supporting patch before
// reporting its finish. A lattice seam has a derivative on each side.
export function environmentGround(
  patches: readonly IEnvironmentState.IPatch[], spaces: ReadonlySet<string>,
): (point: IAutoMovieEnvironmentGround.IPoint) => IAutoMovieEnvironmentGround | null {
  const readers = patches.filter((patch) => spaces.has(patch.support.spaceId)).map((patch) => ({
    ...patch, contains: prepareSurfaceContainsPoint(patch.support.boundary),
    holes: patch.support.holes.map((ring) => prepareSurfaceContainsPoint(ring, false)),
    ground: prepareGroundRule(patch.rule),
  }));
  return (point: IAutoMovieEnvironmentGround.IPoint): IAutoMovieEnvironmentGround | null => {
    const { spaceId, surfaceId, x, z } = point;
    if (!spaces.has(spaceId) || !Number.isFinite(x) || !Number.isFinite(z))
      throw new RangeError("Select a prepared space and a finite world point");
    let known: boolean = surfaceId === undefined;
    let highest: number = -Infinity;
    const hits: typeof readers = [];
    for (const row of readers) {
      const support = row.support;
      if (support.spaceId !== spaceId || (surfaceId !== undefined && surfaceId !== support.surfaceId)) continue;
      known = true;
      if (!row.contains(point) || row.holes.some((hole) => hole(point))) continue;
      const height: number = row.ground.height(x, z);
      if (!Number.isFinite(height)) throw new RangeError("Ground height is not representable");
      if (height < highest) continue;
      if (height > highest) {
        hits.length = 0;
        highest = height;
      }
      hits.push(row);
    }
    if (!known) throw new RangeError(`Unknown surface ${surfaceId}`);
    if (!hits.length) return null;
    const finished = hits.filter((r) => r.finish);
    const owners = finished.length ? finished : hits;
    if (owners.some((r) => r.support.material !== owners[0]!.support.material ||
      r.support.acoustic !== owners[0]!.support.acoustic))
      throw new RangeError("Ambiguous ground finish");
    const { support } = owners[0]!;
    const facets: IAutoMovieEnvironmentGround.IFacet[] = [];
    for (const hit of owners) {
      const id: string = hit.support.surfaceId;
      const rule: IAutoMovieHeightRule = hit.rule;
      if (rule.kind === "heightfield") {
        const u: number = (x - rule.originX) / rule.spacingX;
        const v: number = (z - rule.originZ) / rule.spacingZ;
        for (let i: number = Math.ceil(u - 1); i <= Math.floor(u) && i < rule.columns - 1; ++i)
          for (let j: number = Math.ceil(v - 1); j <= Math.floor(v) && j < rule.rows - 1; ++j) {
            if (i < 0 || j < 0) continue;
            const a: number = i + j * rule.columns;
            const b: number = a + rule.columns;
            const h = rule.samples;
            facets.push({ surfaceId: id,
              risePerX: ((1 - (v - j)) * (h[a + 1]! - h[a]!) + (v - j) * (h[b + 1]! - h[b]!)) / rule.spacingX,
              risePerZ: ((1 - (u - i)) * (h[b]! - h[a]!) + (u - i) * (h[b + 1]! - h[a + 1]!)) / rule.spacingZ });
          }
      } else if (rule.kind === "plane" || rule.kind === "constant")
        facets.push({ surfaceId: id, risePerX: rule.kind === "plane" ? rule.slopeX : 0,
          risePerZ: rule.kind === "plane" ? rule.slopeZ : 0 });
      else {
        const n: IAutoMovieVector3 | null = hit.ground.sample(x, z).normal;
        if (!n || !(n.y > 0)) throw new RangeError("Ground has no upward normal");
        facets.push({ surfaceId: id, risePerX: -n.x / n.y, risePerZ: -n.z / n.y });
      }
    }
    const first = facets[0];
    if (!first) throw new RangeError("Point outside the heightfield samples");
    return { spaceId, surfaceId: support.surfaceId, height: highest, material: support.material,
      acoustic: support.acoustic, availableStart: support.availableStart, facets,
      risePerX: facets.every((f) => f.risePerX === first.risePerX) ? first.risePerX : null,
      risePerZ: facets.every((f) => f.risePerZ === first.risePerZ) ? first.risePerZ : null };
  };
}
