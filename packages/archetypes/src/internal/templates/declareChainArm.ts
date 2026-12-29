import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { mountParts } from "./mountParts";
import type { IMountedPart } from "./IMountedPart";
import type { AutoMovieArchetypeChain as Local } from "../../templates/AutoMovieArchetypeChain";

/** Attach links in order, keeping each rest turn in the two joining ports. */
export function declareChainArm(input: Local.IArm): IAutoMoviePartAssembly {
  const slots: Record<string, IMountedPart> = {};
  let at = A.ref(input.base, input.socket);
  for (const [key, { tip, ...link }] of Object.entries(input.links)) {
    slots[key] = { ...link, at };
    at = A.ref(key, tip);
  }
  return mountParts(input.base, input.body, slots, { ports: { tip: at } });
}
