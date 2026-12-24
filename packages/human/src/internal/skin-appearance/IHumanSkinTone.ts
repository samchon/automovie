import type { IHumanSkinReflectance } from "./IHumanSkinReflectance";

/** One identity's regional diffuse albedo, before any mesh or texture. */
export interface IHumanSkinTone {
  /** Ordinary skin, also the drawn material's base colour. */
  readonly skin: IHumanSkinReflectance;

  /** Every region by its name (`HUMAN_SKIN_REGIONS`). */
  readonly regions: Readonly<Record<string, IHumanSkinReflectance>>;
}
