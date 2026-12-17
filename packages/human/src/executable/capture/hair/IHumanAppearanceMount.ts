import type { IHumanAppearanceChoice } from "./IHumanAppearanceChoice";
import type { IHumanAppearanceProfile } from "./IHumanAppearanceProfile";

/** Scalp hair and brow paint on one rendered instance of one prepared skin. */
export interface IHumanAppearanceMount {
  /**
   * Draw a complete choice, replacing the previous one atomically.
   *
   * Every unsupported or out-of-range field is refused together before any
   * work, in the order hair style, length, curl and hairline, then left and
   * right brow thickness and density. A failure while preparing the cut or
   * binding the brows leaves the drawn hair and skin unchanged. Brow paint
   * needs the skin's linear RGB vertex factors; a surface without them
   * refuses visible brows.
   *
   * Curl classes V to VIII and the rectangular and triangular hairlines have no
   * sourced shape and are refused. So is a cut that does not fit this head, such
   * as one that reaches the shoulders.
   *
   * @param representation `direct` stroke triangles or masked `cards`.
   * @param distance Camera distance in metres that thins and widens the hair, or
   *   null to draw all of it, the default.
   * @throws {AggregateError} Of one RangeError per refused field.
   * @throws {RangeError} For a cut that does not fit the head or an invalid
   *   distance.
   * @throws {Error} After disposal, or when the instance, revision or rest
   *   shape no longer matches the mounted skin.
   */
  apply(
    choice: IHumanAppearanceChoice | undefined,
    representation: "direct" | "cards",
    distance?: number | null,
  ): void;

  readonly profile: IHumanAppearanceProfile;

  /**
   * Remove the hair, restore the original skin colours and release every
   * resource. The instance can then take another mount. Repeat calls do
   * nothing.
   */
  dispose(): void;
}
