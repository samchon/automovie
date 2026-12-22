import type { AutoMovieHumanLimb } from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import { prepareLimbFit } from "./prepareLimbFit";

/** A reader binds the same immutable chain for pickup, carriage and later goal passes. */
export function prepareLimbBinder(): typeof prepareLimbFit {
  const bindings = new Map<IRig, Map<AutoMovieHumanLimb, ReturnType<typeof prepareLimbFit>>>();
  return (rig, limb) => {
    let chains = bindings.get(rig);
    if (!chains) bindings.set(rig, chains = new Map());
    const known = chains.get(limb);
    if (known !== undefined) return known;
    const fit = prepareLimbFit(rig, limb);
    chains.set(limb, fit);
    return fit;
  };
}
