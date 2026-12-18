import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
} from "@automovie/interface";

/**
 * The class each material sounds as when struck, or `null` for `composite`,
 * whose declaration states it.
 *
 * Metals ring as `metal` and masonry, ceramic and paving as `stone`. Ice and
 * glass are stiff, brittle and lightly damped, so ice rings as `glass`. Teflon,
 * hoof keratin and moulded polymers share the low wave speed and moderate
 * damping of `plastic`. Every pliant or fibrous material damps its own waves
 * within a period and sounds as `soft`.
 */
export const MODEL_ACOUSTIC: Readonly<
  Record<AutoMovieModelMaterial, AutoMovieAcousticMaterial | null>
> = Object.freeze({
  rubber: "soft",
  wood: "wood",
  steel: "metal",
  leather: "soft",
  teflon: "plastic",
  sole: "soft",
  hoof: "plastic",
  ice: "glass",
  concrete: "stone",
  asphalt: "stone",
  stone: "stone",
  brick: "stone",
  glass: "glass",
  ceramic: "stone",
  plastic: "plastic",
  paper: "soft",
  fabric: "soft",
  foam: "soft",
  skin: "soft",
  wax: "soft",
  food: "soft",
  aluminium: "metal",
  lead: "metal",
  iron: "metal",
  composite: null,
  felt: "soft",
});
