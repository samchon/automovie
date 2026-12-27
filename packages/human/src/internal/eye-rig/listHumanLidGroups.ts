import type { HumanLidMotion } from "./HumanLidMotion";

/**
 * Every two and more motions that can act together, the smaller groups first. The eye
 * looks to one of two opposite sides, so no group holds both. Nor does one hold a
 * channel with the one before which it gives way: the joints then stand where the
 * latter alone turns them.
 */
export function listHumanLidGroups(
  motions: readonly HumanLidMotion[],
): readonly (readonly HumanLidMotion[])[] {
  const groups: (readonly HumanLidMotion[])[] = [];
  let last: readonly (readonly HumanLidMotion[])[] = motions.map((motion) => [
    motion,
  ]);
  while (last.length > 0) {
    last = last.flatMap((group) =>
      motions
        .slice(motions.indexOf(group.at(-1)!) + 1)
        .filter((next): boolean =>
          !group.some((one): boolean =>
            "axis" in one ? "axis" in next && one.axis === next.axis : "lid" in next && (one.yields === next.name || next.yields === one.name)))
        .map((next): readonly HumanLidMotion[] => [...group, next]));
    groups.push(...last);
  }
  return groups;
}
