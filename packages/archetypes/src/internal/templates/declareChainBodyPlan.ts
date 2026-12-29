import type { IAutoMoviePartRef } from "@automovie/interface";
import { mountParts } from "./mountParts";
import type { AutoMovieArchetypeChain as Local } from "../../templates/AutoMovieArchetypeChain";

/** Repeat one limb definition at keyed ports and return the side and phase of each. */
export function declareChainBodyPlan(input: Local.IPlan): Local.IBody {
  const copies: Record<string, IAutoMoviePartRef> = {};
  const limbs: Record<string, Local.IBody["limbs"][string]> = {};
  for (const [key, { at, side, phase }] of Object.entries(input.places)) {
    copies[key] = at;
    limbs[key] = { side, phase, joint: (input.limb.joinName ?? "limb") + "-" + key };
  }
  const part = mountParts(input.base, input.body, { limb: { ...input.limb, at: { copies } } }, {});
  return { part: input.cages === undefined ? part : { ...part, cages: input.cages }, limbs };
}
