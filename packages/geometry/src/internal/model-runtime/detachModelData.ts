import type { IAutoMovieCompilerQueryContext } from "@automovie/interface";

/** Mutable ownership for location-free asset leaves whose public arrays are writable. */
export function detachModelData<Value>(
  input: IAutoMovieCompilerQueryContext.IData<Value>,
): Value;
export function detachModelData(input: unknown): unknown {
  return structuredClone(input);
}
