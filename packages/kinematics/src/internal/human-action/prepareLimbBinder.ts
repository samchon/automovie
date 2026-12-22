import type { AutoMovieHumanLimb } from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import { prepareLimbFit } from "./prepareLimbFit";

/**
 * A reader binds the same immutable chain for pickup, carriage and later goal passes.
 *
 * @param reference Whether the chains state where goals put them without judging it.
 */
export function prepareLimbBinder(
  reference: boolean = false,
): (rig: IRig, limb: AutoMovieHumanLimb) => ReturnType<typeof prepareLimbFit> {
  const bindings = new Map<IRig, Map<AutoMovieHumanLimb, ReturnType<typeof prepareLimbFit>>>();
  return (rig, limb) => {
    let chains = bindings.get(rig);
    if (!chains) bindings.set(rig, chains = new Map());
    const known = chains.get(limb);
    if (known !== undefined) return known;
    const fit = prepareLimbFit(rig, limb, reference);
    chains.set(limb, fit);
    return fit;
  };
}
