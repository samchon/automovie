import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { mountParts } from "./mountParts";
import type { AutoMovieArchetypeShell } from "../../templates/mechanisms/AutoMovieArchetypeShell";

/** Walls and detachable covers on a spine, with optional seams between their boundaries. */
export function declareShellPart(input: AutoMovieArchetypeShell.IInput): IAutoMoviePartAssembly {
  const assembly = mountParts(input.base, input.body, input.panels, input.publish ?? {});
  return input.seams ? { ...assembly, seams: input.seams } : assembly;
}
