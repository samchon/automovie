import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { mountParts } from "./mountParts";
import type { AutoMovieArchetypeShell as Local } from "../../templates/AutoMovieArchetypeShell";

/** Walls and detachable covers on a spine, with optional seams between their boundaries. */
export function declareShellPart(input: Local.IInput): IAutoMoviePartAssembly {
  const assembly = mountParts(input.base, input.body, input.panels, input.publish ?? {});
  return input.seams ? { ...assembly, seams: input.seams } : assembly;
}
