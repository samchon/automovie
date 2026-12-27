import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeGarmentClosure as C } from "../../models/garment/AutoMovieArchetypeGarmentClosure";

export function declarePairs(
  { id, pairs }: C.ILacing,
  single: boolean = false,
): G.IPart {
  return {
    closures: pairs.map(({ left, right }, i) => ({
      id: single ? id : `${id}.${i}`,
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
