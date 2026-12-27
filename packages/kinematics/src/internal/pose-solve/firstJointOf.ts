import { walkBetweenLinks } from "../rig-asking/walkBetweenLinks";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * Find the link behind the first joint that an unknown moves on the way to a link.
 *
 * @param joined The link from which the way begins, or `null` for the root.
 * @returns -1 where no unknown moves the link.
 */
export function firstJointOf(
  { rig, columns }: Pick<IPoseProblem.IBody, "rig" | "columns">,
  link: number,
  joined: number | null,
): number {
  // The way holds the links of both sides, and those above the link are its own.
  const way: readonly number[] = walkBetweenLinks(rig, link, joined ?? 0);
  let top: number = -1;
  for (let at: number = link; way.includes(at); at = rig.links[at]!.parent) {
    const { first, count } = rig.links[at]!;
    if (
      columns.subarray(first, first + count).some((
      unknown: number,
    ): boolean => unknown >= 0)
    )
      top = at;
  }
  return top;
}
