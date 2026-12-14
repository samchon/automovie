import type { IAutoMovieEffector } from "@automovie/interface";

import type { IArticulatedRigBinding } from "../articulated-rig/IArticulatedRigBinding";
import type { IPreparedArticulation } from "../articulated-rig/IPreparedArticulation";

export function admitEffectors<Link extends string>(
  effectors: readonly IAutoMovieEffector<Link>[],
  binding: IArticulatedRigBinding<Link>,
): IAutoMovieEffector<Link>[] {
  function boneOf(link: Link): IPreparedArticulation<Link> | undefined {
    return binding.ordered[binding.places.get(link) ?? -1];
  }
  const ids: Set<string> = new Set();
  for (const effector of effectors) {
    if (boneOf(effector.link) === undefined)
      throw new RangeError(
        `Effector ${effector.id} names no link ${effector.link}`,
      );
    if (ids.has(effector.id))
      throw new RangeError(`Effector ${effector.id} repeats`);
    ids.add(effector.id);
    const chain: readonly Link[] = effector.chain;
    if (chain.length === 0) continue;
    if (chain[chain.length - 1] !== effector.link)
      throw new RangeError(`Effector ${effector.id}'s chain ends off its link`);
    for (let i: number = 1; i < chain.length; i++)
      if (boneOf(chain[i]!)?.parent !== chain[i - 1])
        throw new RangeError(
          `Effector ${effector.id}'s chain breaks at ${chain[i]}`,
        );
  }
  return effectors.map(
    (effector: IAutoMovieEffector<Link>): IAutoMovieEffector<Link> => ({
      ...effector,
      contact: {
        position: { ...effector.contact.position },
        rotation: { ...effector.contact.rotation },
      },
      chain: [...effector.chain],
    }),
  );
}
