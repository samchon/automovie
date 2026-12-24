import type { IHumanLimbTube } from "./IHumanLimbTube";

/** How deep the end of a tube lies under the common skin, in millimetres. */
export function sinkHumanLimb(
  { reach: { from, to, root, tip, depth, sides }, girdle }: Pick<IHumanLimbTube, "reach" | "girdle">, place: number, direction: number,
): number {
  const before: number = Math.max(0, (root - place) / (root - from));
  const after: number = tip === undefined
    ? 0
    : Math.max(0, (place - tip) / (to - tip));
  const share: number = sides ? Math.cos(direction * Math.PI / 180) ** 2 : 1;
  return depth * girdle * (share * before * before + after * after);
}
