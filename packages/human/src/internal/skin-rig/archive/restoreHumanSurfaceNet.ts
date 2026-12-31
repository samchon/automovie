import type { IHumanSurfaceNet } from "../../profile-loft/IHumanSurfaceNet";
import { checkHumanCutBoundary } from "../../skin-net/checkHumanCutBoundary";
import { resolveHumanRim } from "../../skin-net/resolveHumanRim";
import { scanHumanEdgePaths } from "../../skin-net/scanHumanEdgePaths";
import type { storeHumanSurfaceNet } from "./storeHumanSurfaceNet";

/** A lost row changes the intervals of all siblings. Reject the entire stale net. */
export function restoreHumanSurfaceNet(
  { paths, rims, cuts }: ReturnType<typeof storeHumanSurfaceNet>,
  count: number,
  ownerCount: number,
): IHumanSurfaceNet {
  const splits: Int32Array[] = [];
  // Children can be subdivided later in either direction. Two parents
  // cannot own the same child, and a parent cannot be recreated later.
  const key = (a: number, b: number): string => a < b ? a + "/" + b : b + "/" + a;
  if (!(paths instanceof Int32Array)) throw new Error("Invalid physical edge paths.");
  for (let at = 0; at < paths.length;) {
    const length = paths[at++]!;
    if (length < 3 || length > paths.length - at)
      throw new Error("Incomplete physical edge subdivision.");
    const path = paths.subarray(at, at + length);
    for (const row of path)
      if (row < 0 || row >= count) throw new Error("Missing physical subdivision row.");
    splits.push(path);
    at += length;
  }
  const divided: ReadonlySet<string> = scanHumanEdgePaths(splits, key, (_, kind) => {
    throw new Error(`Ambiguous physical subdivision ${kind}.`);
  });
  const claimed: Set<string> = new Set();
  for (const cut of cuts ?? []) {
    checkHumanCutBoundary(cut, count, ownerCount);
    const { edges } = cut;
    for (let i = 0; i < edges.length; i += 2) {
      const edge = key(edges[i]!, edges[i + 1]!);
      if (divided.has(edge) || claimed.has(edge))
        throw new Error("Superseded or multiply owned physical cut edge.");
      claimed.add(edge);
    }
  }
  const net = { rims, splits, ...(cuts && { cuts }) };
  for (const [name, pair] of Object.entries(rims))
    if (pair.length !== 2 || !(pair[0] instanceof Int32Array) ||
      !(pair[1] instanceof Int32Array) || !resolveHumanRim(net, name, count))
      throw new Error(`Invalid opposing paths at ${name}.`);
  return net;
}
