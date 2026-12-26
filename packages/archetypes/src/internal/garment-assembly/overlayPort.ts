import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";

export function overlayPort({ port, ...overlay }: G.IOverlay): G.IPart {
  return { overlays: [{ ...overlay, runs: port.spans }] };
}
