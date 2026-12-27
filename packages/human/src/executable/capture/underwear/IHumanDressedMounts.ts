import type { IHumanLashMount } from "../eyelashes/IHumanLashMount";
import type { prepareHumanLashMount } from "../eyelashes/prepareHumanLashMount";
import type { prepareHumanAppearanceMount } from "../hair/prepareHumanAppearanceMount";
import type { prepareHumanSkinPaint } from "../skin-appearance/prepareHumanSkinPaint";
import type { prepareHumanUnderwearMount } from "./prepareHumanUnderwearMount";

/** The layers a dressed inspection mounts on its private template, in mounting order. */
export interface IHumanDressedMounts {
  /** A model whose skin and irises were painted before UV seams were split. */
  readonly textured?: {
    /** Each split body vertex's index in the prepared skin. */
    readonly sources: Int32Array;
    readonly clipped?: number;
  };

  /** Apply pigment and iris paint only on the untextured model. */
  readonly paint: typeof prepareHumanSkinPaint;

  /** Scalp hair, and brows reposed on the drawn skin after every placement. */
  readonly appearance: typeof prepareHumanAppearanceMount;

  /** Repose lashes on the drawn lids. Only the lash inspection reads extra lid vertices. */
  readonly lashes: (...args: Parameters<typeof prepareHumanLashMount>) => IHumanLashMount;

  /** The opaque sports set, refitted after every placement. */
  readonly garment: typeof prepareHumanUnderwearMount;
}
