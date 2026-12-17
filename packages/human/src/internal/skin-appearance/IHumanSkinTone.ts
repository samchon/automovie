import type { IHumanSkinReflectance } from "./IHumanSkinReflectance";

/** One identity's regional diffuse albedo, before any mesh or texture. */
export interface IHumanSkinTone {
  /** Ordinary skin, also the drawn material's base colour. */
  readonly skin: IHumanSkinReflectance;

  /** Vermilion of both lips. */
  readonly lip: IHumanSkinReflectance;

  /** Glabrous palms and soles. */
  readonly palm: IHumanSkinReflectance;
}
