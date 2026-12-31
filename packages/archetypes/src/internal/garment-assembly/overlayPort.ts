import type { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";

export function overlayPort({ port, ...overlay }: AutoMovieArchetypeGarment.IOverlay): AutoMovieArchetypeGarment.IPart {
  return { overlays: [{ ...overlay, runs: port.spans }] };
}
