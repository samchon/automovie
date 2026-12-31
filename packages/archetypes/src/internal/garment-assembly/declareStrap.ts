import { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";

export function declareStrap(
  { start, end, free, ...params }: AutoMovieArchetypeGarment.IStrap,
): AutoMovieArchetypeGarment.IBlock {
  const strip: AutoMovieArchetypeGarment.IBlock = AutoMovieArchetypeGarment.strip({
    ...params,
    free: { left: `${params.id}.left`, right: `${params.id}.right`, ...free },
  });
  return {
    ...strip,
    overlays: [start, end].flatMap((onto, index) => {
      const key: string = index ? "top" : "bottom";
      return onto
        ? AutoMovieArchetypeGarment.overlay({ id: `${params.id}.${key}`, port: strip.ports[key]!, onto }).overlays!
        : [];
    }),
  };
}
