import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { blendLoftReadings } from "./blendLoftReadings";
import { boundLoftSolid } from "./boundLoftSolid";
import { readLoftSolid } from "./readLoftSolid";

/**
 * Read the signed distance of a composition at a point. Null means that the
 * point is outside by at least the limit.
 */
export function readLoftComposition(
  tree: ILoftComposition, x: number, y: number, z: number, limit: number = Infinity,
): ILoftComposition.IReading | null {
  if (tree.type === "part") {
    const px: number = tree.mirrored ? -x : x;
    if (boundLoftSolid(tree.solid, 0, px, y, z) >= limit * limit && limit > 0) return null;
    const reading: ILoftSolidReading = readLoftSolid(tree.solid, px, y, z);
    if (reading.distance >= limit) return null;
    if (tree.mirrored) reading.normal[0] *= -1;
    return { distance: reading.distance, parts: [{ part: tree, weight: 1, reading }] };
  }
  if (tree.type === "inlay") return readInlay(tree, x, y, z, limit);
  const { radius, children } = tree;
  if (tree.type === "merge") return readMerge(tree, x, y, z, limit);
  if (tree.type === "union") {
    let result: ILoftComposition.IReading | null = null;
    for (const child of children) {
      // Deep inside one child, another still matters where it is nearly as deep.
      const reach: number = Math.max(result ? result.distance : limit, 0) + radius;
      const other: ILoftComposition.IReading | null = readLoftComposition(child, x, y, z, reach);
      if (other) result = result ? blendLoftReadings(result, other, radius) : other;
    }
    return result;
  }
  let result: ILoftComposition.IReading | null = readLoftComposition(children[0]!, x, y, z, limit);
  for (const child of children.slice(1)) {
    if (!result) return null;
    const reach: number = radius - result.distance;
    if (reach <= 0) continue;
    const cut: ILoftComposition.IReading | null = readLoftComposition(child, x, y, z, reach);
    if (cut) result = negate(blendLoftReadings(negate(result), cut, radius));
  }
  return result;
}

/**
 * Overlapping pieces of one surface merge by the mean of their signed distances,
 * weighted by trust, as range scans do (Curless and Levoy 1996). A soft minimum
 * weighs them as well, so surfaces across a gap stay apart.
 */
function readMerge(
  { radius, children }: ILoftComposition.IBlend, x: number, y: number, z: number, limit: number,
): ILoftComposition.IReading | null {
  const found: { reading: ILoftComposition.IReading; trust: number }[] = [];
  let least: number = Infinity;
  // Where no piece is trusted, the closest one says at least how far away it is.
  let spare: ILoftComposition.IReading | null = null;
  for (const child of children) {
    const reach: number = Math.max(Math.min(limit, least), 0) + 8 * radius;
    const reading: ILoftComposition.IReading | null = readLoftComposition(child, x, y, z, reach);
    if (!reading) continue;
    const trust: number = trustOf(reading);
    if (trust > 0) {
      found.push({ reading, trust });
      least = Math.min(least, reading.distance);
    } else if (!spare || reading.distance < spare.distance) spare = reading;
  }
  if (!found.length) return limit === Infinity ? spare : null;
  let sum: number = 0;
  let distance: number = 0;
  const weights: number[] = found.map(({ reading, trust }) => {
    const weight: number = trust * Math.exp((least - reading.distance) / radius);
    sum += weight;
    distance += weight * reading.distance;
    return weight;
  });
  distance /= sum;
  if (distance >= limit) return null;
  return {
    distance,
    // The mean also turns as the soft minimum passes from one to the other.
    parts: found.flatMap(({ reading }, i) => reading.parts.map((entry) => ({
      ...entry, weight: entry.weight * weights[i]! / sum * (1 - (reading.distance - distance) / radius),
    }))),
  };
}

function trustOf(reading: ILoftComposition.IReading): number {
  let trust: number = 0;
  let sum: number = 0;
  for (const { part: { solid }, weight, reading: { vertices, shares } } of reading.parts) {
    const size: number = Math.abs(weight);
    sum += size;
    trust += size * (solid.trust
      ? shares[0] * solid.trust[vertices[0]]! + shares[1] * solid.trust[vertices[1]]! + shares[2] * solid.trust[vertices[2]]!
      : 1);
  }
  return sum ? trust / sum : 0;
}

/**
 * The inlay stands for the body inside the region. Both pass over into each
 * other across the border by their weighted mean, so the seam cannot swell.
 *
 * Where the two differ, the mean is steeper than a distance. The result is held
 * below the way to the closest surface, so no cell that a surface crosses is
 * skipped.
 */
function readInlay(
  { radius, children: [body, region, inlay] }: ILoftComposition.IInlay, x: number, y: number, z: number, limit: number,
): ILoftComposition.IReading | null {
  const edge: ILoftComposition.IReading | null = readLoftComposition(region, x, y, z, radius + Math.max(limit, 0));
  if (!edge) return readLoftComposition(body, x, y, z, limit);
  const border: number = edge.distance;
  const away: number = Math.abs(border) - radius;
  if (away >= 0) {
    // Beyond the limit the held distance is no smaller than the limit either,
    // as long as the border itself is that far away.
    const reach: number = away + radius / 2 >= limit ? limit : Infinity;
    const reading: ILoftComposition.IReading | null = readLoftComposition(border > 0 ? body : inlay, x, y, z, reach);
    if (!reading) return null;
    const size: number = Math.abs(reading.distance);
    reading.distance = Math.sign(reading.distance) * Math.min(size, away + Math.min(size, radius / 2));
    return reading;
  }
  const a: ILoftComposition.IReading = readLoftComposition(body, x, y, z)!;
  const b: ILoftComposition.IReading = readLoftComposition(inlay, x, y, z)!;
  const t: number = (1 - border / radius) / 2;
  const share: number = t * t * (3 - 2 * t);
  const steep: number = 1 + 0.75 * Math.abs(a.distance - b.distance) / radius;
  // The mean also turns with the way across the border, where the two differ.
  const across: number = 3 * t * (1 - t) * (a.distance - b.distance) / radius;
  return {
    distance: ((1 - share) * a.distance + share * b.distance) / steep,
    parts: [
      ...a.parts.map((entry) => ({ ...entry, weight: entry.weight * (1 - share) })),
      ...b.parts.map((entry) => ({ ...entry, weight: entry.weight * share })),
      ...edge.parts.map((entry) => ({ ...entry, weight: entry.weight * across })),
    ],
  };
}

function negate(reading: ILoftComposition.IReading): ILoftComposition.IReading {
  return {
    distance: -reading.distance,
    parts: reading.parts.map((entry) => ({ ...entry, weight: -entry.weight })),
  };
}
