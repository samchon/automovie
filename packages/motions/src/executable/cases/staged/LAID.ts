import type { IAutoMovieMaterial, IAutoMovieStagingLayer } from "@automovie/interface";

const matter = (id: string, [r, g, b]: readonly [number, number, number], roughness: number): IAutoMovieMaterial => ({
  id, name: id, baseColor: { r, g, b, a: null, hex: null }, metallic: 0, roughness, emissive: null, opacity: 1, baseColorTexture: null,
});

/** What the staged cases lay over a surface: how it looks, and the slope in degrees at which it stays. All of it is chosen. */
export const LAID = {
  /** Dug earth lies as steep as dry sand. */
  earth: { material: matter("earth", [0.09, 0.055, 0.03], 0.95), repose: 35 },

  /** Foam of soap sticks to a face and to hair. */
  foam: { material: matter("foam", [0.9, 0.9, 0.9], 0.8), repose: 120 },
} as const satisfies Readonly<Record<string, Pick<IAutoMovieStagingLayer, "material" | "repose">>>;
