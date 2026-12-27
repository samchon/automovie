import { HUMAN_SURFACE_PARTS } from "../skin-rig/HUMAN_SURFACE_PARTS";

/**
 * Charts of the wall that carries the forehead and the scalp.
 *
 * The neck runs into the trunk without a border, so both charts count, and each
 * reader bounds the surface by height or by the hairline.
 *
 * @param owners Surface owner names by owner index.
 * @returns The owner indices of the head's wall and the trunk.
 */
export function resolveHumanHeadCharts(
  owners: readonly string[],
): ReadonlySet<number> {
  const { head, trunk }: typeof HUMAN_SURFACE_PARTS = HUMAN_SURFACE_PARTS;
  const names: ReadonlySet<string> = new Set([
    ...head!.owners,
    ...trunk!.owners,
  ]);
  return new Set(
    owners.flatMap((name: string, i: number): number[] => (names.has(name)
      ? [i]
      : [])),
  );
}
