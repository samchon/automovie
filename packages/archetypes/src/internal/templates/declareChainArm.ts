import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeChain } from "../../templates/mechanisms/AutoMovieArchetypeChain";
import type { IAutoMovieArchetypeMounted } from "../../templates/mechanisms/IAutoMovieArchetypeMounted";
import { mountParts } from "./mountParts";

/** Attach links in order, keeping each rest turn in the two joining ports. */
export function declareChainArm(input: AutoMovieArchetypeChain.IArm): IAutoMoviePartAssembly {
  const slots: Record<string, IAutoMovieArchetypeMounted> = {};
  let at = AutoMovieArchetypePart.ref(input.base, input.socket);
  for (const [key, link] of Object.entries(input.links)) {
    const { tip, ...slot } = link;
    slots[key] = { ...slot, at };
    at = AutoMovieArchetypePart.ref(key, tip);
  }
  return mountParts(input.base, input.body, slots, {
    ...input.publish,
    ports: { ...(input.publish?.ports ?? {}), tip: at },
  });
}
