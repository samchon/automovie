import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { mountParts } from "./mountParts";
import type { IMountedPart } from "./IMountedPart";
import type { AutoMovieArchetypeLeaves as Local } from "../../templates/AutoMovieArchetypeLeaves";

/** Hinged leaves with separate travel and a rest coordinate at each pivot. */
export function declareLeavesPart(input: Local.IInput): IAutoMoviePartAssembly {
  const slots = new Map<string, IMountedPart>();
  for (const [key, { swing, home, ...leaf }] of Object.entries(input.leaves))
    slots.set(key, { ...leaf, joint: { type: "hinge", range: swing, ...(home === undefined ? {} : { home }) } });
  return mountParts(input.base, input.body, Object.fromEntries(slots), input.publish ?? {});
}
