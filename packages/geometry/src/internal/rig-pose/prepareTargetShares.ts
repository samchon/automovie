import type { IAutoMovieModelOutput } from "@automovie/interface";

import { skinScaleTarget } from "../skin-keys/skinScaleTarget";
import type { INumberedRig } from "./INumberedRig";
import type { ITargetShare } from "./ITargetShare";

/** Index the rig's outputs once. Each mesh can have different spellings of a channel. */
export function prepareTargetShares(
  { coordinates }: Pick<INumberedRig, "coordinates">,
  outputs: readonly Pick<IAutoMovieModelOutput, "channel" | "factor" | "to">[],
): (names: readonly string[]) => readonly (readonly ITargetShare[])[] {
  const numbers = new Map<string, number>();
  coordinates.forEach(({ motion, of }, number) => {
    if (motion === "channel") numbers.set(of, number);
  });
  const direct = new Map<string, ITargetShare[]>();
  const stated = new Set<string>();
  for (const { channel, factor, to } of outputs) {
    const number = numbers.get(channel);
    if (number === undefined) continue;
    stated.add(channel);
    const target = targetOf(to);
    if (target === null) continue;
    const shares = direct.get(target);
    const share = { channel: number, factor };
    if (shares) shares.push(share);
    else direct.set(target, [share]);
  }
  const free = new Map<string, { id: string; channel: number }[]>();
  coordinates.forEach(({ motion, of: id }, channel) => {
    if (motion !== "channel" || stated.has(id)) return;
    const lower = id.toLowerCase();
    const group = free.get(lower);
    if (group) group.push({ id, channel });
    else free.set(lower, [{ id, channel }]);
  });
  return (names) => {
    const all = new Set(names);
    return names.map((name) => {
      const shares = direct.get(name)?.map((share) => ({ ...share })) ?? [];
      for (const { id, channel } of free.get(name.toLowerCase()) ?? [])
        if (id === name || !all.has(id)) shares.push({ channel, factor: 1 });
      return shares;
    });
  };
}

/** The morph target that an output moves, or `null` when it moves something else. */
function targetOf(to: IAutoMovieModelOutput["to"]): string | null {
  if (to.type === "morph") return to.target;
  return to.type === "scale" ? skinScaleTarget(to) : null;
}
