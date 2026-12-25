import type { IScenicContainerInputs } from "./IScenicContainerInputs";


/** Readable names for the five scene props. */
export const SCENIC_CONTAINER_NAMES: Readonly<
  Record<IScenicContainerInputs.Kind, string>
> = {
  coilBasket: "coil basket",
  woodenFishBasket: "wooden fish basket",
  plankCoffer: "plank coffer",
  moldedCrate: "molded crate",
  cargoPod: "cargo pod",
};
