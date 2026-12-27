import type { IAutoMovieMesh } from "@automovie/interface";

/** Vertices of a skin that follow a link, by whether they follow anything else as well. */
interface IHungVertices {
  readonly alone: number[];
  readonly shared: number[];
}

/**
 * Which vertices each of some links and what hangs on it carry, read in one pass over the skin.
 *
 * @param parentOf The link on which each link hangs.
 */
export function listHungVertices(
  { joints, boneIndices, weights, influences = 4 }: NonNullable<IAutoMovieMesh["skin"]>, parentOf: ReadonlyMap<string, string>, links: readonly string[],
): readonly IHungVertices[] {
  const found: readonly IHungVertices[] = links.map(() => ({ alone: [], shared: [] }));
  /** The links that carry each joint of the skin. */
  const carriers: readonly (readonly number[])[] = joints.map((name) => {
    const over: number[] = [];
    for (let one: string | undefined = name; one !== undefined; one = parentOf.get(one)) if (links.includes(one)) over.push(links.indexOf(one));
    return over;
  });
  const held: Int32Array = new Int32Array(links.length);
  const touched: number[] = [];
  for (let v: number = 0; v < weights.length / influences; ++v) {
    let all: number = 0;
    for (let k: number = influences * v; k < influences * (v + 1); ++k) {
      if (!(weights[k]! > 0)) continue;
      ++all;
      for (const link of carriers[boneIndices[k]!]!) if (held[link]!++ === 0) touched.push(link);
    }
    for (const link of touched) {
      (held[link] === all ? found[link]!.alone : found[link]!.shared).push(v);
      held[link] = 0;
    }
    touched.length = 0;
  }
  return found;
}
