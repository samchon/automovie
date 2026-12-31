import type { AutoMovieArchetypeGarmentSeam } from "../../../primitives/garment/AutoMovieArchetypeGarmentSeam";

/** Sew a port onto a line inside another piece. */
export function overlayPort({ port, ...overlay }: AutoMovieArchetypeGarmentSeam.IOverlay): AutoMovieArchetypeGarmentSeam.IPart {
  return { overlays: [{ ...overlay, runs: port.spans }] };
}
