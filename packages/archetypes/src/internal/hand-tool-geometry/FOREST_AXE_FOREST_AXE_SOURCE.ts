import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * Gränsfors Bruk's Scandinavian Forest Axe, read at the maker.
 */
export const FOREST_AXE_FOREST_AXE_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Gränsfors Bruk, Scandinavian Forest Axe 430",
      address: "https://www.gransforsbruk.com/en/p/scandinavian-forest-axe",
      reads: "64 cm and 1.2 kg",
    },
    {
      type: "web",
      title: "Gränsfors Bruks AB, The Axe Book (2005), ISBN 91-975532-5-5",
      address: "https://www.canadianoutdoorequipment.com/downloads/TheAxeBook.pdf",
      reads: "p. 9, a 3 1/2 in face, a 25 in hickory handle and a 2 lb head",
    },
  ],
};
