import type {
  IAutoMovieConstraintError,
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionMovementClothClosure,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IClosurePair } from "./IClosurePair";
import { closureError } from "./closureError";
import { closureState } from "./closureState";
import type * as Closures from "./contracts";

/**
 * Bind by chart and retained flat vertex, never by a coincident world point.
 *
 * @param fastened Ids of the sites that are shut before the first stroke.
 */
export function prepareGarmentClosures(
  mesh: IAutoMovieGarmentTopology,
  sites: readonly IAutoMovieGarmentClosure[],
  mechanism: IAutoMovieMotionMovementClothClosure.IMechanism,
  fastened: readonly string[] = [],
): IAutoMovieResult<Closures.IState, IAutoMovieConstraintError, null> {
  const zip: boolean = mechanism.type === "zipper";
  const dimension: number = mechanism.type === "zipper"
    ? mechanism.width
    : mechanism.radius;
  if (dimension <= 0)
    return closureError("mechanism", dimension, "a positive button radius or slider width");
  if (sites.length < (zip ? 2 : 1))
    return closureError("sites", sites.length, "at least one button or two zipper stops");

  const vertices: Map<string, number> = new Map();
  function key(panel: string, point: IAutoMovieVector2): string {
    return `${panel}:${point.x}:${point.y}`;
  }
  for (const [draw, point] of mesh.flat.entries()) {
    const token: string = key(mesh.panels[draw]!, point);
    vertices.set(token, vertices.has(token) ? -1 : mesh.particles[draw]!);
  }
  const next: Map<number, number> = new Map();
  if (zip)
    for (const rim of mesh.rims)
      for (const [i, particle] of rim.particles.entries())
        next.set(particle, rim.particles[(i + 1) % rim.particles.length]!);
  const used: Set<number> = new Set();
  const names: Set<string> = new Set();
  const track: IClosurePair[] = [];
  const fans: Map<number, [number, number][]> = new Map();
  let forward: boolean | undefined;
  let distance: number = 0;
  for (const [i, site] of sites.entries()) {
    // The cut names the vertices of its own closures. It places them along an
    // edge, which need not return the declared coordinates bit for bit.
    const sewn: IAutoMovieGarmentTopology.IClosure | undefined = mesh.closures?.find(
      ({ id }) => id === site.id,
    );
    const left: number = sewn
      ? mesh.particles[sewn.left]!
      : (vertices.get(key(site.left.panel, site.left.point)) ?? -1);
    const right: number = sewn
      ? mesh.particles[sewn.right]!
      : (vertices.get(key(site.right.panel, site.right.point)) ?? -1);
    const path: string = `sites[${i}]`;
    if (!site.id || names.has(site.id) || left < 0 || right < 0 || left === right ||
        used.has(left) || used.has(right))
      return closureError(path, site, "unique names and distinct retained material vertices");
    names.add(site.id);
    used.add(left);
    used.add(right);
    const a: number = mesh.masses[left]!;
    const b: number = mesh.masses[right]!;
    if (a <= 0 || b <= 0)
      return closureError(path, [a, b], "two positive particle masses");
    if (zip && i > 0) {
      const prior: IClosurePair = track[i - 1]!;
      const previous: IAutoMovieGarmentClosure = sites[i - 1]!;
      forward ??= next.get(prior.left) === left;
      if (next.get(forward ? prior.left : left) !== (forward ? left : prior.left) ||
          next.get(forward ? right : prior.right) !== (forward ? prior.right : right) ||
          previous.left.panel !== site.left.panel || previous.right.panel !== site.right.panel)
        return closureError(path, site, "adjacent teeth in opposite rim order on continuous tracks");
      const from: IAutoMovieVector2 = previous.left.point;
      const to: IAutoMovieVector2 = site.left.point;
      const end: number = distance + Math.hypot(to.x - from.x, to.y - from.y);
      if (end <= distance)
        return closureError(path, end, "strictly increasing material travel");
      distance = end;
    }
    const fan: [number, number][] = [];
    if (!zip) fans.set(right, fan);
    track.push({
      id: site.id,
      left,
      right,
      mass: a,
      share: b / (a + b),
      distance,
      fan,
    });
  }
  if (!zip)
    for (let i: number = 0; i < mesh.indices.length; i += 3)
      for (let j: number = 0; j < 3; ++j) {
        const particle: number = mesh.particles[mesh.indices[i + j]!]!;
        fans.get(particle)?.push([
          mesh.particles[mesh.indices[i + (j + 1) % 3]!]!,
          mesh.particles[mesh.indices[i + (j + 2) % 3]!]!,
        ]);
      }
  const shut: IClosurePair[] = track.filter(({ id }) => fastened.includes(id));
  // A slider shuts every tooth below it.
  const open: number = track.findIndex(({ id }) => !fastened.includes(id));
  if (zip && open >= 0 && shut.length > open)
    return closureError("sites", track[open]!.id, "teeth shut without a gap from the lower stop to the slider");
  return {
    success: true,
    value: closureState(
      track,
      mechanism,
      3 * mesh.masses.length,
      new Set(shut.map(({ id }) => id)),
      zip ? (shut.at(-1)?.distance ?? 0) : 0,
    ),
  };
}
