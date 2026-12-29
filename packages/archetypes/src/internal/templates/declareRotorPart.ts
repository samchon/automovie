import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { mountParts } from "./mountParts";
import type { IMountedPart } from "./IMountedPart";
import type { AutoMovieArchetypeRotor as Local } from "../../templates/AutoMovieArchetypeRotor";

/** One revolving hub with fixed members carried on its own ports. */
export function declareRotorPart(input: Local.IInput): IAutoMoviePartAssembly {
  const hub: IMountedPart = { ...input.hub, joint: { type: "hinge", range: "endless" } };
  const slots: Record<string, IMountedPart> = { hub };
  for (const [key, { socket, ...blade }] of Object.entries(input.members))
    slots[key] = { ...blade, at: A.ref("hub", socket) };
  return mountParts(input.base, input.body, slots, input.publish ?? {});
}
