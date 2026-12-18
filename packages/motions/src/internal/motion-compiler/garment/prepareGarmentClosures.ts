import type {
  IAutoMovieConstraintError,
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentTopology,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { AutoMovieMotionGarmentClosures as Closures } from "../../../garment/AutoMovieMotionGarmentClosures";
import type { IClosurePair } from "./IClosurePair";
import { closureError } from "./closureError";
import { closureState } from "./closureState";

/** Bind by chart and retained flat vertex, never by a coincident world point. */
export function prepareGarmentClosures(
  mesh: IAutoMovieGarmentTopology,
  sites: readonly IAutoMovieGarmentClosure[],
  mechanism: Closures.IMechanism,
): IAutoMovieResult<Closures.IState, IAutoMovieConstraintError, null> {
  const zip: boolean = mechanism.type === "zipper";
  const dimension: number = mechanism.type === "zipper"
    ? mechanism.width
    : mechanism.radius;
  if (!(dimension > 0 && Number.isFinite(dimension)))
    return closureError("mechanism", dimension, "a finite positive button radius or slider width");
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
    const left: number = vertices.get(key(site.left.panel, site.left.point)) ??
      -1;
    const right: number = vertices.get(key(site.right.panel, site.right.point)) ??
      -1;
    const path: string = `sites[${i}]`;
    if (!site.id || names.has(site.id) || left < 0 || right < 0 || left === right ||
        used.has(left) || used.has(right))
      return closureError(path, site, "unique names and distinct retained material vertices");
    names.add(site.id);
    used.add(left);
    used.add(right);
    const a: number = mesh.masses[left]!;
    const b: number = mesh.masses[right]!;
    if (!(a > 0 && b > 0 && Number.isFinite(a + b)))
      return closureError(path, [a, b], "two finite positive particle masses with a finite sum");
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
      if (!(Number.isFinite(end) && end > distance))
        return closureError(path, end, "strictly increasing finite material travel");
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
  return {
    success: true,
    value: closureState(track, mechanism, 3 * mesh.masses.length, new Set(), 0),
  };
}
