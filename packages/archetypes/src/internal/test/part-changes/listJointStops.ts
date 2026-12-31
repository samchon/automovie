import type { IPartProducts } from "./IPartProducts";

/** Both limits and the middle of each joint with a range, by the id of the joint. */
export function listJointStops(
  { joints }: IPartProducts,
): Readonly<Record<string, readonly [least: number, middle: number, greatest: number]>> {
  return Object.fromEntries(
    (joints ?? []).flatMap(({ id, axes }) =>
      axes.flatMap(({ range }) =>
        range === null ? [] : [[id, [range[0], (range[0] + range[1]) / 2, range[1]] as const]],
      )),
  );
}
