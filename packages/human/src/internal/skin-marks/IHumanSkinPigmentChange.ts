/**
 * How a mark changes the pigments of the skin it lies on. Each volume fraction
 * becomes `scale * own + add`.
 */
export interface IHumanSkinPigmentChange {
  /** Epidermal melanin. */
  readonly melanin: { readonly scale: number; readonly add: number };

  /** Dermal blood. */
  readonly haemoglobin: { readonly scale: number; readonly add: number };
}
