import type { AutoMovieArchetypeGarmentClosure } from "../../../primitives/garment/AutoMovieArchetypeGarmentClosure";

/** Join ordered crossover pairs with one countable closures limit. */
export function declarePairs({
  id,
  pairs,
}: AutoMovieArchetypeGarmentClosure.ILacing): AutoMovieArchetypeGarmentClosure.IPart {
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
