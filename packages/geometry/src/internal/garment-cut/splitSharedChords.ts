import type { IAutoMovieVector2 } from "@automovie/interface";

/**
 * Give a chord between two outline vertices its own midpoint when sewing would
 * lay it on another edge, keeping separate folds independent.
 *
 * @param particles Particle of each outline vertex. Later vertices are alone on
 *   theirs.
 * @param lines Edges of each drawn line. One that gains a midpoint becomes two.
 */
export function splitSharedChords(
  mesh: { flat: IAutoMovieVector2[]; panels: string[]; indices: number[] },
  particles: readonly number[],
  lines: readonly [number, number][][] = [],
): void {
  const { flat, indices, panels } = mesh;
  /** First index of the face on the left of each directed edge. */
  const faces: Map<string, number> = new Map();
  /** How many edges of the flat cloth lie on each pair of particles. */
  const shared: Map<string, number> = new Map();
  const chords: [number, number][] = [];
  const pair = (u: number, v: number): string => {
    const a: number = particles[u]!;
    const b: number = particles[v]!;
    return a < b ? `${a}:${b}` : `${b}:${a}`;
  };
  const enter = (i: number): void => {
    for (let k: number = 0; k < 3; ++k)
      faces.set(`${indices[i + k]}:${indices[i + (k + 1) % 3]}`, i);
  };
  for (let i: number = 0; i < indices.length; i += 3) enter(i);
  for (const key of faces.keys()) {
    const [u, v] = key.split(":").map(Number) as [number, number];
    if (u >= particles.length || v >= particles.length) continue;
    const inner: boolean = faces.has(`${v}:${u}`);
    if (inner && u > v) continue;
    const edge: string = pair(u, v);
    shared.set(edge, (shared.get(edge) ?? 0) + 1);
    if (inner) chords.push([u, v]);
  }
  for (const [u, v] of chords) {
    if (particles[u] !== particles[v] && shared.get(pair(u, v)) === 1) continue;
    const a: IAutoMovieVector2 = flat[u]!;
    const b: IAutoMovieVector2 = flat[v]!;
    const middle: number =
      flat.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }) - 1;
    panels.push(panels[u]!);
    for (const edges of lines) {
      const at: number = edges.findIndex(
        ([from, to]) => (from === u && to === v) || (from === v && to === u),
      );
      if (at >= 0)
        edges.splice(at, 1, [edges[at]![0], middle], [middle, edges[at]![1]]);
    }
    for (const [from, to] of [
      [u, v],
      [v, u],
    ] as const) {
      const i: number = faces.get(`${from}:${to}`)!;
      const tip: number = [0, 1, 2].map((k) => indices[i + k]!)
        .find((w) => w !== from && w !== to)!;
      indices.splice(i, 3, from, middle, tip);
      const half: number = indices.push(middle, to, tip) - 3;
      enter(i);
      enter(half);
    }
  }
}
