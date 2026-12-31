import type { IAutoMoviePartRef } from "@automovie/interface";

import type { AutoMovieArchetypeChain } from "../../templates/mechanisms/AutoMovieArchetypeChain";
import type { IAutoMovieArchetypeMounted } from "../../templates/mechanisms/IAutoMovieArchetypeMounted";
import { mountParts } from "./mountParts";

/** Repeat one limb definition at keyed ports and return the side and join of each. */
export function declareChainBodyPlan(input: AutoMovieArchetypeChain.IPlan): AutoMovieArchetypeChain.IBody {
  const copies = new Map<string, IAutoMoviePartRef>();
  const limbs = new Map<string, AutoMovieArchetypeChain.IBody["limbs"][string]>();
  for (const [key, { at, side }] of Object.entries(input.places)) {
    copies.set(key, at);
    limbs.set(key, { side, joint: (input.limb.joinName ?? "limb") + "-" + key });
  }
  const limb: IAutoMovieArchetypeMounted = {
    ...input.limb,
    at: { copies: Object.fromEntries(copies) },
  };
  const part = mountParts(input.base, input.body, { limb }, input.publish ?? {});
  return { part: input.cages === undefined ? part : { ...part, cages: input.cages }, limbs: Object.fromEntries(limbs) };
}
