import type { AutoMovieArchetypeFaceMask } from "../../models/props/equipment/AutoMovieArchetypeFaceMask";

/** A mask's cords, wire and pleats where the author states none: all authored. */
export const FACE_MASK_BUILD: Readonly<AutoMovieArchetypeFaceMask.IBuild> = {
  cord: 0.0012,
  cordDensity: 0.3,
  loops: { lower: 0.25, upper: 0.75 },
  pleats: { lower: 0.25, middle: 0.5, upper: 0.75 },
  pleatSpan: 0.98,
  bridge: 0.5,
  front: 0.5,
  chin: 0.25,
  wire: { lean: 26, spread: 25 },
  loopColor: "#f4f4f2",
  pleatColor: "#6ea9c2",
  wireColor: "#cfd3d6",
};
