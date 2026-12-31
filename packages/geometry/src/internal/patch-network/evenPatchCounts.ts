import type { AutoMovieGeometryPatchNetwork } from "../../geometry/surface/AutoMovieGeometryPatchNetwork";

/**
 * Each free curve flips the parity of the one or two patches using it.
 * Sweep a spanning forest towards the exterior, which accepts either parity.
 * A closed component with an odd root has no admissible assignment.
 */
export function evenPatchCounts(
  { curves, patches }: AutoMovieGeometryPatchNetwork.IInput,
  uses: readonly (readonly number[])[],
): { raised: number[]; refused?: number } {
  const outside = patches.length;
  const links: [number, number][][] = Array.from(
    { length: outside + 1 },
    () => [],
  );
  curves.forEach(({ free }, i) => {
    const [a, b = outside] = uses[i]!;
    if (free && a !== undefined) {
      links[a]!.push([b, i]);
      links[b]!.push([a, i]);
    }
  });
  const odd = patches.map((patch) =>
    patch.reduce((sum, side) => sum ^ (curves[side.curve]!.count % 2), 0),
  );
  odd.push(0);
  const seen = new Uint8Array(links.length);
  const raised: number[] = [];
  for (let root = outside; root >= 0; --root) {
    if (seen[root]) continue;
    seen[root] = 1;
    const tree: [number, number, number][] = [[root, -1, -1]];
    for (const [node] of tree)
      for (const [other, id] of links[node]!) {
        if (seen[other]) continue;
        seen[other] = 1;
        tree.push([other, node, id]);
      }
    for (const [node, parent, id] of tree.reverse()) {
      if (!odd[node] || node === outside) continue;
      if (parent === -1) return { raised, refused: node };
      odd[parent]! ^= 1;
      raised.push(id);
    }
  }
  return { raised };
}
