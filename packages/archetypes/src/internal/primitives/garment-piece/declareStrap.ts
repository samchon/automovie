import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypeGarmentBand } from "../../../primitives/garment/AutoMovieArchetypeGarmentBand";

/** A strip whose named short ends attach to lines on another panel. */
export function declareStrap({
  start,
  end,
  free,
  ...params
}: AutoMovieArchetypeGarmentPiece.IStrap): AutoMovieArchetypeGarmentPiece.IBlock {
  const strip: AutoMovieArchetypeGarmentPiece.IBlock = AutoMovieArchetypeGarmentBand.strip({
    ...params,
    free: { left: `${params.id}.left`, right: `${params.id}.right`, ...free },
  });
  return {
    ...strip,
    overlays: [start, end].flatMap((onto, index) => {
      const key: string = index ? "top" : "bottom";
      return onto
        ? AutoMovieArchetypeGarmentSeam.overlay({
            id: `${params.id}.${key}`,
            port: strip.ports[key]!,
            onto,
          }).overlays!
        : [];
    }),
  };
}
