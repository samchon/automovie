import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";

export function declareStrap(
  { start, end, free, ...params }: G.IStrap,
): G.IBlock {
  const strip: G.IBlock = G.strip({
    ...params,
    free: { left: `${params.id}.left`, right: `${params.id}.right`, ...free },
  });
  return {
    ...strip,
    overlays: [start, end].flatMap((onto, index) => {
      const key: string = index ? "top" : "bottom";
      return onto
        ? G.overlay({ id: `${params.id}.${key}`, port: strip.ports[key]!, onto }).overlays!
        : [];
    }),
  };
}
