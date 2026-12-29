import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { mountParts } from "./mountParts";
import type { IMountedPart } from "./IMountedPart";
import type { AutoMovieArchetypeChain as Local } from "../../templates/AutoMovieArchetypeChain";

/** A branch may grow from any earlier branch or terminate in a supplied part. */
export function declareChainGrowth(root: Local.IRoot, branches: Readonly<Record<string, IMountedPart>>): IAutoMoviePartAssembly {
  return mountParts(root.base, root.body, branches, {});
}
