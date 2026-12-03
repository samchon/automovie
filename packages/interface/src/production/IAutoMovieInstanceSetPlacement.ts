import type { IAutoMovieCompiledInstancePrototype } from "./IAutoMovieCompiledInstancePrototype";
import type { IAutoMovieCompiledInstanceSet } from "./IAutoMovieCompiledInstanceSet";

/**
 * What an instance set needs to regenerate one of its members.
 *
 * A compiled instance set already is one. A design record is not: the world
 * resolves its route name, and its prototype table omits the base model's
 * default. Resolve both before asking, so the default is counted once.
 */
export interface IAutoMovieInstanceSetPlacement
  extends Pick<
    IAutoMovieCompiledInstanceSet,
    | "id"
    | "count"
    | "model"
    | "layout"
    | "route"
    | "anchor"
    | "facingDeg"
    | "seed"
    | "variation"
  > {
  /**
   * Weighted prototype choices with the default first, or absent when the base
   * model is the only choice.
   *
   * This follows the compiled table, which includes the default. A caller
   * holding a design prepends `{ id: "default", model, weight: 1 }`.
   */
  prototypes?: readonly Pick<
    IAutoMovieCompiledInstancePrototype,
    "id" | "model" | "weight"
  >[];
}
