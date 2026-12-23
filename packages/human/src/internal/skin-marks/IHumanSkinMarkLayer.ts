import type { IHumanSkinMarkField } from "./IHumanSkinMarkField";
import type { IHumanSkinPigmentChange } from "./IHumanSkinPigmentChange";

/** A field of marks with its colour. */
export interface IHumanSkinMarkLayer extends IHumanSkinMarkField {
  /**
   * Linear RGB that a full mark multiplies the skin's colour by, or the pigments
   * it changes.
   */
  readonly ink: readonly [number, number, number] | IHumanSkinPigmentChange;
}
