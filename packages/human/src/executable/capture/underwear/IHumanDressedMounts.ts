import type { prepareHumanLashMount } from "../eyelashes/prepareHumanLashMount";
import type { prepareHumanAppearanceMount } from "../hair/prepareHumanAppearanceMount";
import type { prepareHumanSkinPaint } from "../skin-appearance/prepareHumanSkinPaint";
import type { prepareHumanUnderwearMount } from "./prepareHumanUnderwearMount";

/** The layers a dressed inspection mounts on its private template, in mounting order. */
export interface IHumanDressedMounts {
  /** Skin pigment and iris paint. */
  readonly paint: typeof prepareHumanSkinPaint;

  /** Scalp hair and brow paint, which reads the painted skin as its original. */
  readonly appearance: typeof prepareHumanAppearanceMount;

  /** Lashes, reposed on the drawn lids after every placement. */
  readonly lashes: typeof prepareHumanLashMount;

  /** The opaque sports set, refitted after every placement. */
  readonly garment: typeof prepareHumanUnderwearMount;
}
