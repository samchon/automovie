import type { AutoMovieCompilerDurability } from "./AutoMovieCompilerDurability";
import type { IAutoMovieCompilerScope } from "./IAutoMovieCompilerScope";

/** Identity returned by membership or enumeration in a bound request. */
export interface IAutoMovieCompilerInput<Collection extends string> extends IAutoMovieCompilerScope {
  /** Input family inside the module. */
  readonly collection: Collection;

  /** Stable declaration id in the owner's scope. */
  readonly id: string;

  /** Assignment by the owning collection. A seed follows its declaration. */
  readonly durability: AutoMovieCompilerDurability;
}
