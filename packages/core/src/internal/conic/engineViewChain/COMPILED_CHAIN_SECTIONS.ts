import type { AutoMovieGeometryConicOperations } from "@automovie/geometry";
import type { IAutoMovieViewChain } from "@automovie/interface";

type ICompiledChainSection = AutoMovieGeometryConicOperations.ICompiledChainSection;

/** WeakMap cache attaching SoA arc buffers to immutable `ISection` objects. */
export const COMPILED_CHAIN_SECTIONS: WeakMap<
  IAutoMovieViewChain.ISection,
  ICompiledChainSection
> = new WeakMap();
