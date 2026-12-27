import type { IHumanSkinRings } from "./IHumanSkinRings";

/**
 * Take the share of every other part of the body from the skin of a ring.
 *
 * The bones of its own part go on dividing the skin among themselves as they did. A ring that followed one bone alone would be
 * a stiff band in a trunk whose skin blends from bone to bone there, and would show as a line across the back.
 *
 * Where the skin follows one part alone already, a ring changes nothing, so these vertices are known as well.
 *
 * @param palette The joint of each row of `weights`.
 * @param parents The bone that each bone rides.
 * @param weights How far each vertex follows each joint without the rings.
 * @param resolution The least share that counts.
 * @returns The shares of the joints at each vertex that is known, which add up to one.
 */
export function shareHumanRings(
  { limbs, bones }: IHumanSkinRings, palette: readonly string[], parents: ReadonlyMap<string, string | null>,
  weights: readonly ArrayLike<number>[], resolution: number,
): ReadonlyMap<number, ReadonlyMap<number, number>> {
  /** The limb of a bone, or -1 for the trunk. */
  const partOf = (bone: string): number => {
    for (
      let one: string | null = bone;
      one !== null;
      one = parents.get(one) ?? null
    )
      if (
      limbs.includes(one)
    )
      return limbs.indexOf(one);
    return -1;
  };
  const slotsOf: ReadonlyMap<number, readonly number[]> = new Map(
    [-1, ...limbs.keys()].map((part) => [
      part,
      palette.flatMap((bone, slot) => (partOf(bone) === part ? [slot] : [])),
    ]),
  );
  const known: Map<number, ReadonlyMap<number, number>> = new Map();
  for (let v: number = 0; v < weights[0]!.length; ++v) {
    const bone: string | undefined = bones.get(v);
    let [own, whole]: [readonly number[] | undefined, number] = [undefined, 0];
    if (bone !== undefined) {
      own = slotsOf.get(partOf(bone))!;
      for (const slot of own) whole += weights[slot]![v]!;
    } else for (const slots of slotsOf.values()) {
      let sum: number = 0;
      for (const slot of slots) sum += weights[slot]![v]!;
      if (sum > 1 - resolution) [own, whole] = [slots, sum];
    }
    if (own === undefined) continue;
    const shares: Map<number, number> = new Map();
    for (const slot of own)
      if (weights[slot]![v]! > 0) shares.set(slot, weights[slot]![v]! / whole);
    known.set(
      v,
      shares.size > 0 ? shares : new Map([[palette.indexOf(bone!), 1]]),
    );
  }
  return known;
}
