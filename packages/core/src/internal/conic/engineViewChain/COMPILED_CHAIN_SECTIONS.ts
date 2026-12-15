import type { IAutoMovieViewChain } from "@automovie/interface";

import type { ICompiledChainSection } from "./ICompiledChainSection";

/** WeakMap cache attaching SoA arc buffers to immutable `ISection` objects. */
export const COMPILED_CHAIN_SECTIONS: WeakMap<
  IAutoMovieViewChain.ISection,
  ICompiledChainSection
> = new WeakMap();
