import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { JAEGER_POCKET } from "./JAEGER_POCKET";

/** The chest pocket with what the author states in place of its shares. */
export function chestPocket(
  { breastPocket }: Pick<Shirt.IParams, "breastPocket">,
): Shirt.IPocket {
  return {
    ...JAEGER_POCKET,
    ...(typeof breastPocket === "object" ? breastPocket : {}),
  };
}
