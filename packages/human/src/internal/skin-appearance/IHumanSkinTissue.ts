/** Layers and blood of a person's skin, apart from its pigments. */
export interface IHumanSkinTissue {
  /** Thickness of the epidermis, millimetres. */
  readonly epidermisMm: number;

  /** Share of the blood that carries oxygen, from zero to one. */
  readonly oxygenation: number;
}
