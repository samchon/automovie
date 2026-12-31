import type { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeGarmentClosure } from "../../models/garment/AutoMovieArchetypeGarmentClosure";

export function declarePairs(
  { id, pairs }: AutoMovieArchetypeGarmentClosure.ILacing,
): AutoMovieArchetypeGarment.IPart {
  return {
    closures: pairs.map(({ left, right }, i) => ({
      id: `${id}.${i}`,
      left,
      right,
    })),
    limits: [
      {
        path: `${id}.pairs`,
        value: pairs.length,
        minimum: 1,
        reason: "a fastening joins at least one pair",
      },
    ],
  };
}
