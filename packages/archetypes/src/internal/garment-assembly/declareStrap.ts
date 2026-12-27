import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import { declareStrip } from "./declareStrip";
import { overlayPort } from "./overlayPort";

export function declareStrap(
  { start, end, free, ...params }: G.IStrap,
): G.IBlock {
  const strip: G.IBlock = declareStrip({
    ...params,
    free: { left: `${params.id}.left`, right: `${params.id}.right`, ...free },
  });
  return {
    ...strip,
    overlays: [start, end].flatMap((onto, index) => {
      const key: string = index ? "top" : "bottom";
      return onto
        ? overlayPort({ id: `${params.id}.${key}`, port: strip.ports[key]!, onto }).overlays!
        : [];
    }),
  };
}
