import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import type { MATTER_DENSITIES } from "./MATTER_DENSITIES";

/**
 * How each matter looks where a piece states no color or roughness of its own: an sRGB swatch
 * and the roughness of its surface. Estimates by eye, not measured data.
 */
export const MATTER_LOOKS: Readonly<
  Record<
    keyof typeof MATTER_DENSITIES,
    { readonly color: `#${string}`; readonly roughness: number }
  >
> = {
  aluminium: { color: "#b9bcc0", roughness: SURFACE_ROUGHNESS.brushedSteel },
  ceramic: { color: "#efece4", roughness: SURFACE_ROUGHNESS.glazedCeramic },
  concrete: { color: "#8f8d88", roughness: 0.95 },
  fabric: { color: "#c9c3b6", roughness: SURFACE_ROUGHNESS.wovenCloth },
  foam: { color: "#d8c65a", roughness: 0.95 },
  food: { color: "#b07a45", roughness: SURFACE_ROUGHNESS.cookedFood },
  glass: { color: "#cfe4ee", roughness: SURFACE_ROUGHNESS.glass },
  iron: { color: "#2f3033", roughness: 0.6 },
  lead: { color: "#6d7075", roughness: 0.6 },
  leather: { color: "#6b4a32", roughness: 0.6 },
  paper: { color: "#eee9dc", roughness: SURFACE_ROUGHNESS.bareCard },
  plastic: { color: "#3a3d42", roughness: SURFACE_ROUGHNESS.mouldedPlastic },
  rubber: { color: "#232427", roughness: 0.85 },
  steel: { color: "#a8acb1", roughness: SURFACE_ROUGHNESS.brushedSteel },
  stone: { color: "#7f7c78", roughness: 0.8 },
  wax: { color: "#efe6cf", roughness: 0.5 },
  wood: { color: "#a9794c", roughness: SURFACE_ROUGHNESS.smoothWood },
};
