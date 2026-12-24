import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import * as V from "../vectors/vector3";
import type { IBoneHeat } from "./IBoneHeat";
import type { IBoneHeatInput } from "./IBoneHeatInput";
import { solveCoverHeat } from "./solveCoverHeat";

/**
 * How far each vertex of a surface follows each bone.
 *
 * A bone held at one gives heat to the surface while the others are held at zero, and the
 * temperature at rest is its weight: `-Δw + Hw = Hp`. A vertex takes heat from its nearest
 * bone alone, by `H = 1 / d²` over the distance `d`, if the straight way to it runs inside
 * the body, and none otherwise. Of `k` bones equally near, each gives `1 / d²`. Where the
 * weights are known, they stay and pass heat on to their neighbours.
 *
 * `Δ` is the cotangent Laplacian that the paper takes from Meyer et al. 2003. Every row is
 * multiplied by its vertex's area, which makes the system symmetric. The area is a third of
 * the triangles around, so that all of the surface counts once.
 *
 * The law reads bones and a surface alone, so a person, a horse and a glove are the same to it.
 *
 * @reference Baran and Popović 2007, "Automatic rigging and animation of 3D characters",
 *   section 4, equation 1.
 */
export function boneHeat(
  { vertices, triangles, bones, tolerance, sees, held = new Map() }: IBoneHeatInput,
): IBoneHeat {
  const count: number = vertices.length;
  if (!bones.some((bars) => bars.length))
    throw new RangeError("A surface needs a bone to follow");
  const areas: Float64Array = new Float64Array(count);
  const diagonal: Float64Array = new Float64Array(count);
  const edges: Map<number, IQuadraticEdge> = new Map();
  /** A vertex nearer to the first one of the same connected piece, or itself. */
  const joined: Int32Array = Int32Array.from(vertices, (_, i) => i);
  for (let i: number = 0; i < triangles.length; i += 3)
    for (let k: number = 0; k < 3; ++k) {
      // The angle at one corner weighs the edge across from it.
      const corner: number = triangles[i + k]!;
      const a: number = triangles[i + (k + 1) % 3]!;
      const b: number = triangles[i + (k + 2) % 3]!;
      const toA: IAutoMovieVector3 = V.subtract(
        vertices[a]!,
        vertices[corner]!,
      );
      const toB: IAutoMovieVector3 = V.subtract(
        vertices[b]!,
        vertices[corner]!,
      );
      const twice: number = V.length(V.cross(toA, toB));
      // A triangle without area carries no heat.
      if (!twice) continue;
      areas[corner]! += twice / 6;
      const flow: number = V.dot(toA, toB) / twice / 2;
      diagonal[a]! += flow;
      diagonal[b]! += flow;
      const row: number = Math.min(a, b);
      const column: number = Math.max(a, b);
      const edge = edges.get(row * count + column);
      if (edge) edge.value -= flow;
      else edges.set(row * count + column, { row, column, value: -flow });
      const [low, high] = [first(a), first(b)].sort((x, y) => x - y) as [
        number,
        number,
      ];
      joined[high] = low;
    }

  const loads: Float64Array[] = bones.map(() => new Float64Array(count));
  /** The first vertex of each piece that has a heated or a held one. */
  const warm: Set<number> = new Set();
  for (const i of held.keys()) warm.add(first(i));
  /** What each vertex that sees no bone would take from its nearest ones. */
  const cold: (readonly [vertex: number, bones: readonly number[], heat: number])[] = [];
  for (const [i, vertex] of vertices.entries()) {
    if (held.has(i)) continue;
    const nearest: readonly (readonly [bone: number, point: IAutoMovieVector3, distance: number])[] = bones.flatMap(
      (bars, bone) => {
        let best: readonly [number, IAutoMovieVector3, number] | undefined;
        for (const [from, to] of bars) {
          const point: IAutoMovieVector3 = nearestOn(vertex, from, to);
          const distance: number = V.distance(vertex, point);
          if (!best || distance < best[2]) best = [bone, point, distance];
        }
        return best ? [best] : [];
      },
    );
    const least: number = nearest.reduce(
      (all, [, , distance]) => Math.min(all, distance),
      Infinity,
    );
    // A vertex on no triangle has nobody else to follow, so its heat needs no measure.
    const heat: number = (areas[i]! || 1) / Math.max(least, tolerance) ** 2;
    // The surface places its own points no finer than its tolerance.
    const near = nearest.filter(([, , distance]) => distance <= least + tolerance);
    const seen: readonly number[] = near.filter(([, point]) => sees(i, point))
      .map(([bone]) => bone);
    if (seen.length) {
      warm.add(first(i));
      take(i, seen, heat);
    } else cold.push([i, near.map(([bone]) => bone), heat]);
  }
  const blind: Set<number> = new Set();
  for (const [i, near, heat] of cold) {
    if (warm.has(first(i))) continue;
    blind.add(first(i));
    take(i, near, heat);
  }

  // A held vertex leaves the system and gives its neighbours a load.
  const free: number[] = [];
  const place: Int32Array = new Int32Array(count).fill(-1);
  for (let i: number = 0; i < count; ++i)
    if (!held.has(i)) place[i] = free.push(i) - 1;
  const open: IQuadraticEdge[] = [];
  for (const { row, column, value } of edges.values()) {
    const [from, to] = [place[row]!, place[column]!];
    if (from !== -1 && to !== -1) {
      open.push({ row: from, column: to, value });
      continue;
    }
    if (from === -1 && to === -1) continue;
    const [known, unknown] = from === -1 ? [row, column] : [column, row];
    for (const [bone, share] of held.get(known)!)
      loads[bone]![unknown]! -= value * share;
  }
  const weights: Float64Array[] = bones.map(() => new Float64Array(count));
  for (const [i, shares] of held)
    for (const [bone, share] of shares) weights[bone]![i] = share;
  if (!free.length) return { weights, blind: [...blind] };

  const taking: readonly number[] = bones.flatMap((_, bone) =>
    loads[bone]!.some((load) => load !== 0) ? [bone] : [],
  );
  const solved: readonly Float64Array[] = solveCoverHeat(
    Float64Array.from(free, (i) => diagonal[i]!),
    open,
    taking.map((bone) => Float64Array.from(free, (i) => loads[bone]![i]!)),
  );
  // Two flat triangles whose angles across their edge exceed a half turn can carry a
  // share slightly past its ends. A weight has none there.
  for (const [at, i] of free.entries()) {
    const shares: number[] = solved.map((weight) => Math.max(0, weight[at]!));
    const sum: number = shares.reduce((a, b) => a + b, 0);
    for (const [k, bone] of taking.entries())
      weights[bone]![i] = shares[k]! / sum;
  }
  return { weights, blind: [...blind] };

  function take(i: number, from: readonly number[], heat: number): void {
    for (const bone of from) {
      loads[bone]![i]! += heat;
      diagonal[i]! += heat;
    }
  }

  function first(i: number): number {
    let at: number = i;
    while (joined[at] !== at) {
      joined[at] = joined[joined[at]!]!;
      at = joined[at]!;
    }
    return at;
  }
}

/** The point of a straight piece that is nearest to another point. */
function nearestOn(
  point: IAutoMovieVector3,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieVector3 {
  const along: IAutoMovieVector3 = V.subtract(to, from);
  const square: number = V.dot(along, along);
  if (!square) return from;
  const share: number = V.dot(V.subtract(point, from), along) / square;
  return V.add(from, V.scale(along, Math.min(1, Math.max(0, share))));
}
