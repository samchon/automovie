import type { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";

export function joinPorts({ a, b, ...seam }: AutoMovieArchetypeGarment.IJoin): AutoMovieArchetypeGarment.IPart {
  return {
    seams: [
      {
        ...seam,
        a: a.spans,
        b: [...b.spans].reverse().map(({ from, to, ...span }) => ({
          ...span,
          from: to,
          to: from,
        })),
      },
    ],
  };
}
