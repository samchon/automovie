import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentClosure } from "../../../primitives/garment/AutoMovieArchetypeGarmentClosure";

/** Join the free ends at one knot. */
export function declareTie(
  params: IAutoMovieGarmentDeclaration.IClosure,
): AutoMovieArchetypeGarmentClosure.IPart {
  return { closures: [params] };
}
