import type { IHumanSkinReflectance } from "./IHumanSkinReflectance";

/** One identity's regional diffuse albedo, before any mesh or texture. */
export interface IHumanSkinTone {
  /** Ordinary skin, also the drawn material's base colour. */
  readonly skin: IHumanSkinReflectance;

  /** Vermilion of both lips. */
  readonly lip: IHumanSkinReflectance;

  /** What is left between each measured lip and the colour of its pigments, CIELAB units (`pigmentHumanLips`). */
  readonly lipResiduals: readonly number[];

  /** Glabrous palms and soles. */
  readonly palm: IHumanSkinReflectance;

  /** Cheeks, nose and ears at their reddest. */
  readonly flush: IHumanSkinReflectance;

  /** Skin where melanin gathers most between its patches. */
  readonly tan: IHumanSkinReflectance;

  /** Skin under the eye at its darkest. */
  readonly shade: IHumanSkinReflectance;

  /** Nail bed under its plate. */
  readonly nail: IHumanSkinReflectance;

  /** Free edge of a nail. */
  readonly edge: IHumanSkinReflectance;
}
