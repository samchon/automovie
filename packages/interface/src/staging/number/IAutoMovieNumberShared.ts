import type { IAutoMovieStagingNumber } from "./IAutoMovieStagingNumber";

/** One value for all uses in a group occurrence or a member's pass. */
export interface IAutoMovieNumberShared {
  readonly type: "shared";

  /**
   * A local name selects the innermost unlabelled group. `@label/name`
   * selects the innermost group with that label. Each `../` before the
   * name skips one matching group, as in `../name` or `@label/../name`.
   * Distinct names keep independent draws even for identical declarations.
   */
  readonly id: string;

  /**
   * Bind `@label/name` to the enclosing cycle with that label. Each `../`
   * skips one matching cycle. Each member owns a value per pass and separate
   * values for its `before` and `after` statements. Absent, the group keeps
   * its value through all nested passes.
   */
  readonly pass?: true;

  /**
   * The same declaration at every use of this name within its scope.
   * The owning group or member supplies the bodies and manners.
   * Each use retains its own unit bounds.
   */
  readonly number: IAutoMovieStagingNumber;

  /** Require a positive value before using it in a ratio. Absent, either sign and zero are allowed. */
  readonly positive?: true;
}
