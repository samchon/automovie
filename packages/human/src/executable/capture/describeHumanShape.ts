import type { IHumanSurface } from "../../internal/profile-loft/IHumanSurface";
import { longestHumanShapeEdge } from "./longestHumanShapeEdge";

/**
 * Count the indexed sides of the actual skin before the display splits it by
 * owner. A closed fissure may have coincident points on opposite walls.
 */
export function describeHumanShape({ positions, owners, indices, parts }: Pick<
  IHumanSurface, "positions" | "owners" | "indices" | "parts"
>): string {
  // A first incidence records its direction. A second either closes the
  // edge or repeats the direction. No further incidence can close it.
  type Edge = 1 | -1 | "closed" | "repeated" | "multiple";
  const edges: Map<number, Edge> = new Map();
  const used = new Uint8Array(owners.length);
  let vertices = 0;
  for (let i: number = 0; i < indices.length; ++i) {
    const a: number = indices[i]!;
    if (!used[a]) {
      used[a] = 1;
      ++vertices;
    }
    const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    const key: number = Math.min(a, b) * owners.length + Math.max(a, b);
    const prior: Edge | undefined = edges.get(key);
    const way = a < b ? 1 : -1;
    if (prior === undefined) edges.set(key, way);
    else if (typeof prior === "number") edges.set(key, prior === way ? "repeated" : "closed");
    else edges.set(key, "multiple");
  }
  let open: number = 0;
  let repeated: number = 0;
  let multiple: number = 0;
  for (const edge of edges.values()) {
    if (typeof edge === "number") ++open;
    else if (edge === "repeated") ++repeated;
    else if (edge === "multiple") ++multiple;
  }
  const euler: number = vertices - edges.size + indices.length / 3;
  const result: string = `${vertices} vertices, ${open} open edges, ${repeated} same direction, ${multiple} non-manifold edges, Euler ${euler}, ${owners.length - vertices} unused points`;
  const edge = longestHumanShapeEdge(positions, indices);
  if (!edge) return result;
  const end = (v: number): string =>
    `${parts[owners[v]!]}[${v}] (${positions.subarray(3 * v, 3 * v + 3).join(", ")})`;
  return `${result}, longest ${edge.length} m from ${end(edge.from)} to ${end(edge.to)}`;
}
