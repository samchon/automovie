import type { IAutoMovieCompilerQueryContext } from "../../compiler";
import type { IChild } from "./IChild";
import type { IKey } from "./IKey";

/** Observe one key or its absence, including on a null parent. */
export interface IChildren<Value> {
  /**
   * Read only the requested branch.
   *
   * A present null or undefined retains its projection. An absent field
   * returns undefined and remains a dependency.
   */
  child<Name extends IKey<Value>>(
    name: Name,
  ): IAutoMovieCompilerQueryContext.IProjection<IChild<Value, Name>> | undefined;
}
