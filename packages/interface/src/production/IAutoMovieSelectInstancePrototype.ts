import type { IAutoMovieCompiledInstancePrototype } from "./IAutoMovieCompiledInstancePrototype";
import type { IAutoMovieInstancePrototypeChoices } from "./IAutoMovieInstancePrototypeChoices";

/**
 * Instance-set identity and complete choice table needed for deterministic
 * prototype selection.
 */
export namespace IAutoMovieSelectInstancePrototype {
  /**
   * The instance-set fields that resolve an explicit prototype, or draw one for
   * a stable slot address.
   *
   * A set with a prototype table draws from it; a compiled table starts with
   * the base model's default. A set without a table draws its base model under
   * the id `default`. An explicit member names its choice, and naming one the
   * table lacks refuses. An explicitly empty table refuses.
   *
   * Otherwise the slot's seeded sample is spent across the weights in table
   * order. The last choice takes what remains, including float residue. The
   * caller admits positive weights and valid slot addresses.
   *
   * The returned choice is the table's own entry, with any extra fields kept.
   * No cache survives the call.
   */
  export interface IInstanceSet<
    Choice extends Pick<
      IAutoMovieCompiledInstancePrototype,
      "id" | "model" | "weight"
    >,
  > extends IAutoMovieInstancePrototypeChoices.IInstanceSet<Choice> {
    /** Stable set id, named in refusals; it does not enter the draw. */
    id: string;

    /**
     * Seed combined with the zero-based slot address and the prototype salt.
     * Renaming actors or the set does not change the sample.
     */
    seed: number;
  }
}
