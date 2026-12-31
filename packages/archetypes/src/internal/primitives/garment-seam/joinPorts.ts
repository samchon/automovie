import type { AutoMovieArchetypeGarmentSeam } from "../../../primitives/garment/AutoMovieArchetypeGarmentSeam";

/** Join matching ports, reversing the second port's span order and directions. */
export function joinPorts({ a, b, ...seam }: AutoMovieArchetypeGarmentSeam.IJoin): AutoMovieArchetypeGarmentSeam.IPart {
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
