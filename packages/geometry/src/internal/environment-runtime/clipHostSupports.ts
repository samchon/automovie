import type {
  IAutoMovieEnvironment, IAutoMoviePlanarRegion, IAutoMovieVector3,
} from "@automovie/interface";

import { combineHostPlans } from "./combineHostPlans";
import { planeHeight } from "../surface-ground/planeHeight";
import type { IEnvironmentState } from "./IEnvironmentState";
import { groundShape } from "./groundShape";

/** Subtract all mouths from each affected support, including notches and disconnected remains. */
export function clipHostSupports(
  state: IEnvironmentState, spaces: IAutoMovieEnvironment.ISpace[],
  openings: ReadonlyMap<string, IAutoMoviePlanarRegion[]>, digest: (value: unknown) => string,
): void {
  if (!openings.size) return;
  const replacements = new Map<string, IEnvironmentState.IPatch[]>();
  const xy = ({ x, z }: IAutoMovieVector3) => ({ x, y: z });
  for (const patch of state.patches) {
    const { support, rule } = patch;
    const cuts = openings.get(support.spaceId);
    if (!cuts || rule.kind !== "plane" || support.kind !== "floor") continue;
    const diff = combineHostPlans([{ outer: support.boundary.map(xy),
      holes: support.holes.map((h) => h.map(xy)) }], cuts, "difference");
    if (!diff.value) continue;
    const ring = (points: IAutoMoviePlanarRegion["outer"]) => points.map(({ x, y }) =>
      ({ x, z: y, y: planeHeight(rule.originHeight, rule.slopeX, rule.slopeZ, x, y) }));
    replacements.set(support.surfaceId, diff.value.map((part, i) => ({
      ...patch, support: { ...support, boundary: ring(part.outer), holes: (part.holes ?? []).map(ring),
        surfaceId: support.surfaceId + (i ? "/cut/" + i : "") },
    })));
  }
  const patches = state.patches.flatMap((p) => replacements.get(p.support.surfaceId) ?? [p]);
  const collisions = state.collisions.flatMap((c) => c.geometry.kind === "ground"
    ? replacements.get(c.geometry.surfaceId)?.map((p) => groundShape(p, digest)) ?? [c] : [c]);
  state.patches.length = 0;
  for (const p of patches) state.patches.push(p);
  state.collisions.length = 0;
  for (const c of collisions) state.collisions.push(c);
  const update = (ids: readonly string[]): string[] => ids.flatMap((id) =>
    replacements.get(id)?.map((p) => p.support.surfaceId) ?? [id]);
  for (const [i, space] of spaces.entries())
    if (openings.has(space.id)) spaces[i] = { ...space, surfaces: update(space.surfaces) };
  // The uncut layer can belong to a retained record too, so a cut one is another object.
  for (const [i, layer] of state.layers.entries()) {
    let cut: boolean = false;
    const parts = layer.spaces.map((space) => {
      if (!space.surfaces?.some((id) => replacements.has(id))) return space;
      cut = true;
      return { ...space, surfaces: update(space.surfaces) };
    });
    if (cut) state.layers[i] = { ...layer, spaces: parts };
  }
}
