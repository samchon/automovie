import type { AutoMovieArchetypeRefrigerator } from "../../models/architecture/interior/AutoMovieArchetypeRefrigerator";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";

/**
 * The build of a fridge-freezer. Walls, glass, doors and handles are authored.
 *
 * @reference Bosch, KGN36NL30M,
 *   https://bosch-home.com/ae/en/mkt-product/fridges-freezers/fridge-freezers/freestanding-fridge-freezers-with-freezer-at-bottom/KGN36NL30M:
 *   the freezer's 87 l of the 302 l net capacity, taken as a share of the height
 *   since both compartments have one width and depth here, and the four shelves
 *   of its fridge compartment. The machine space behind a real freezer is not
 *   drawn.
 * @reference Bosch, KGN 36A63 manual, p. 6,
 *   https://www.manualsdir.com/manuals/17511/bosch-kgn-36a63.html?page=6: the
 *   90 degrees its door opens 55 mm from a wall.
 */
export const REFRIGERATOR_BUILD: AutoMovieArchetypeRefrigerator.IBuild = {
  bodyColor: APPLIANCE_LOOK.white,
  metalColor: APPLIANCE_LOOK.metal,
  shelfColor: "#cfe3e8",
  freezer: 87 / 302,
  shelves: 4,
  swing: 90,
  wall: 0.04,
  door: 0.05,
  glass: 0.006,
  glassDensity: 2.5,
  handle: { radius: 0.0125, length: 0.3, reach: 0.04, mount: 0.008 },
};
