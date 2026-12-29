import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { mountParts } from "./mountParts";
import type { IMountedPart } from "./IMountedPart";
import type { AutoMovieArchetypeKeyField as Local } from "../../templates/AutoMovieArchetypeKeyField";

/** Independent keys pressed along the local axes of their sockets. */
export function declareKeyFieldPart(input: Local.IInput): IAutoMoviePartAssembly {
  const slots: Record<string, IMountedPart> = {};
  for (const [key, { stroke, ...button }] of Object.entries(input.keys))
    slots[key] = { ...button, joint: { type: "slide", range: [0, stroke] } };
  return mountParts(input.base, input.body, slots, input.publish ?? {});
}
