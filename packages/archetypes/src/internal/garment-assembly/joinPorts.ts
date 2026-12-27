import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";

export function joinPorts({ a, b, ...seam }: G.IJoin): G.IPart {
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
