import type { AutoMovieArchetypeSpacecraft } from "../../models/vehicles/air/AutoMovieArchetypeSpacecraft";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";

/**
 * The build of the fictional craft. Every figure is authored, and the density is
 * that of aluminium.
 */
export const SPACECRAFT_BUILD: Readonly<AutoMovieArchetypeSpacecraft.IBuild> = {
  skin: 0.08,
  nose: { length: 0.3, width: 0.6, sill: 0.48, windscreen: 0.36 },
  hatch: { swing: 90, grip: 0.18, gripHeight: 1.03, gripInset: 0.15 },
  handrail: {
    length: 0.32,
    height: 1.63,
    standoff: 0.1,
    aft: 1.2,
    forward: 3.6,
  },
  grip: 0.016,
  seat: {
    width: 0.52,
    depth: 0.48,
    height: 0.46,
    back: 0.5,
    base: 0.24,
    fromSide: 0.6,
    behindNose: 0.64,
  },
  console: { width: 0.72, depth: 0.44, height: 0.86, base: 0.24, ahead: 0.02 },
  controls: {
    apart: 0.4,
    aft: 0.1,
    length: 0.14,
    grip: 0.1,
    radius: 0.015,
    tilt: 15,
    slide: 0.06,
  },
  engine: { mouth: 0.3, throat: 0.12, length: 0.5, wall: 0.02, height: 1.2 },
  density: MATERIAL_DENSITIES.aluminium,
  hullColor: "#aab6bb",
  deckColor: "#64717a",
  hatchColor: "#d18a47",
  glassColor: "#284955",
  railColor: "#dfb144",
};
