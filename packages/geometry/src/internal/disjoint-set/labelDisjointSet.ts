import { createDisjointSet } from "./createDisjointSet";
import { findDisjointSet } from "./findDisjointSet";

/*
 * The least element of each element's set, after every link has joined its two
 * ends. The larger root goes under the smaller one, as `dsuMerge` in MuJoCo's
 * `engine_island.c` links them, so the labels do not depend on the links'
 * order.
 */
/**
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the joining of two
 * trees
 */
export function labelDisjointSet(
  size: number,
  links: Iterable<readonly [number, number]>,
): readonly number[] {
  const parent: number[] = createDisjointSet(size);
  for (const [a, b] of links) {
    const first: number = findDisjointSet(parent, a);
    const second: number = findDisjointSet(parent, b);
    parent[Math.max(first, second)] = Math.min(first, second);
  }
  return parent.map((_: number, at: number): number =>
    findDisjointSet(parent, at),
  );
}
