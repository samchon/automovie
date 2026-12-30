import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Which vertices each of some links and what hangs on it carry, read in one pass over the skin.
 *
 * @param parentOf The link on which each link hangs.
 * @param links Links whose descendants count towards their own share.
 * @param rows Opening and closing shapes require only rows shared across a joint.
 */
export function listHungVertices(
  { joints, boneIndices, weights, influences = 4 }: NonNullable<IAutoMovieMesh["skin"]>, parentOf: ReadonlyMap<string, string>, links: readonly string[],
  rows: "all" | "shared" = "all",
): readonly IHungVertices[] {
  const found: readonly IHungVertices[] = links.map(() => ({
    alone: [],
    shared: [],
  }));
  const first: Map<string, number> = new Map();
  links.forEach((link, i) => {
    if (!first.has(link)) first.set(link, i);
  });
  /** The links that carry each joint of the skin. */
  const carriers: readonly (readonly number[])[] = joints.map((name) => {
    const over: number[] = [];
    for (
      let one: string | undefined = name;
      one !== undefined;
      one = parentOf.get(one)
    ) {
      const index: number | undefined = first.get(one);
      if (index !== undefined) over.push(index);
    }
    return over;
  });
  const held: Int32Array = new Int32Array(links.length);
  const touched: number[] = [];
  function countCarriers(k: number): void {
    for (const link of carriers[boneIndices[k]!]!)
      if (held[link]!++ === 0) touched.push(link);
  }
  for (let v: number = 0; v < weights.length / influences; ++v) {
    let all: number = 0;
    let pending: number = -1;
    for (let k: number = influences * v; k < influences * (v + 1); ++k) {
      if (!(weights[k]! > 0)) continue;
      ++all;
      // One influence alone cannot cross a joint. Defer its palette
      // lookup until a second positive weight makes sharing possible.
      if (rows === "shared" && all === 1) {
        pending = k;
        continue;
      }
      if (pending >= 0) {
        countCarriers(pending);
        pending = -1;
      }
      countCarriers(k);
    }
    for (const link of touched) {
      if (held[link] !== all) found[link]!.shared.push(v);
      else if (rows === "all") found[link]!.alone.push(v);
      held[link] = 0;
    }
    touched.length = 0;
  }
  return found;
}

/** Vertices of a skin that follow a link, by whether they follow anything else as well. */
interface IHungVertices {
  readonly alone: number[];
  readonly shared: number[];
}
