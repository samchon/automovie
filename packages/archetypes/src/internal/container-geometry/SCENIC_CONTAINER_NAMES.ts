import type { AutoMovieArchetypeScenicContainer } from "../../models/props/container/AutoMovieArchetypeScenicContainer";

/** Readable names for the five scene props. */
export const SCENIC_CONTAINER_NAMES: Readonly<
  Record<AutoMovieArchetypeScenicContainer.Kind, string>
> = {
  coilBasket: "coil basket",
  woodenFishBasket: "wooden fish basket",
  plankCoffer: "plank coffer",
  moldedCrate: "molded crate",
  cargoPod: "cargo pod",
};
