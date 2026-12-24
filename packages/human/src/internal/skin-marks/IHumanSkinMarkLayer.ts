import type { IHumanSkinMarkField } from "./IHumanSkinMarkField";
import type { IHumanSkinPigmentChange } from "./IHumanSkinPigmentChange";

/** A field of marks with its colour. */
export interface IHumanSkinMarkLayer extends IHumanSkinMarkField {
  /** Its full change of the skin's pigments. */
  readonly ink: IHumanSkinPigmentChange;
}
