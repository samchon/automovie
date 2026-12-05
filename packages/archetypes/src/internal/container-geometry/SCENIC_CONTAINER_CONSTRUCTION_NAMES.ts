import type { CreateScenicContainerKind } from "./CreateScenicContainerKind";

/**
 * Readable names for the five scene props.
 */
export const SCENIC_CONTAINER_CONSTRUCTION_NAMES: Readonly<Record<CreateScenicContainerKind, string>> = {
  coilBasket: "coil basket",
  woodenFishBasket: "wooden fish basket",
  plankCoffer: "plank coffer",
  moldedCrate: "molded crate",
  cargoPod: "cargo pod",
};
