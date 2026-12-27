import { createMeshEdgeKey } from "../mesh-topology/physicalMeshPartition/createMeshEdgeKey";

/**
 * One Catmull-Clark refinement. Interpolate the prescribed curves exactly
 * and use the ordinary face, edge and vertex masks elsewhere. Every edge
 * has a single midpoint across the whole network, including the seams.
 */
export function refinePatchNetwork(
  points: number[][], faces: number[][], curves: number[][],
): number[][] {
  const count = points.length;
  const key = createMeshEdgeKey(count);
  const pair = (a: number, b: number) => key(Math.min(a, b), Math.max(a, b));
  const border = new Set<number | string>();
  const pinned = new Uint8Array(count);
  for (const curve of curves)
    curve.forEach((id, i) => {
      pinned[id] = 1;
      if (i) border.add(pair(curve[i - 1]!, id));
    });
  const adjacent: number[][] = Array.from({ length: count }, () => []);
  const neighbours: number[][] = Array.from({ length: count }, () => []);
  const edges = new Map<number | string, { a: number; b: number; faces: number[]; id: number }>();
  function mean(ids: number[]): number[] {
    return points[ids[0]!]!.map((_, k) =>
      ids.reduce((sum, id) => sum + points[id]![k]!, 0) / ids.length,
    );
  }
  for (const face of faces) {
    const centre = points.push(mean(face)) - 1;
    face.forEach((a, i) => {
      const b = face[(i + 1) % 4]!;
      adjacent[a]!.push(centre);
      neighbours[a]!.push(b);
      const edge = pair(a, b);
      const other = edges.get(edge);
      if (other) other.faces.push(centre);
      else edges.set(edge, { a, b, faces: [centre], id: -1 });
    });
  }
  for (const [key, edge] of edges) {
    const { a, b } = edge;
    edge.id =
      points.push(mean(border.has(key) ? [a, b] : [a, b, ...edge.faces])) - 1;
  }
  const next = points.slice(0, count);
  for (let i = 0; i < count; ++i) {
    const n = adjacent[i]!.length;
    if (pinned[i] || !n) continue;
    const f = mean(adjacent[i]!);
    const around = mean(neighbours[i]!);
    next[i] =
      points[i]!.map((value, k) => (f[k]! + around[k]! + (n - 2) * value) / n);
  }
  next.forEach((point, i) => {
    points[i] = point;
  });
  const mid = (a: number, b: number): number => edges.get(pair(a, b))!.id;
  curves.forEach((curve, j) => {
    curves[j] = curve.flatMap((id, i) => i ? [mid(curve[i - 1]!, id), id] : [id]);
  });
  return faces.flatMap((face, i) =>
    face.map((a, k) => [
      a,
      mid(a, face[(k + 1) % 4]!),
      count + i,
      mid(a, face[(k + 3) % 4]!),
    ]),
  );
}
