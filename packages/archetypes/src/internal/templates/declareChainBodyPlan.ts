import type { IAutoMoviePartRef } from "@automovie/interface";
import { mountParts } from "./mountParts";
import type { AutoMovieArchetypeChain as Local } from "../../templates/AutoMovieArchetypeChain";

/** Repeat one limb definition at keyed ports and return the side and join of each. */
export function declareChainBodyPlan(input: Local.IPlan): Local.IBody {
  const copies = new Map<string, IAutoMoviePartRef>();
  const limbs = new Map<string, Local.IBody["limbs"][string]>();
  for (const [key, { at, side }] of Object.entries(input.places)) {
    copies.set(key, at);
    limbs.set(key, { side, joint: (input.limb.joinName ?? "limb") + "-" + key });
  }
  const limb = { ...input.limb, at: { copies: Object.fromEntries(copies) } };
  const part = mountParts(input.base, input.body, { limb }, {});
  return { part: input.cages === undefined ? part : { ...part, cages: input.cages }, limbs: Object.fromEntries(limbs) };
}
