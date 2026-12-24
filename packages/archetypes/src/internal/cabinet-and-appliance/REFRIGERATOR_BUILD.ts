import type { AutoMovieArchetypeRefrigerator } from "../../models/architecture/interior/AutoMovieArchetypeRefrigerator";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";

/** The thickness of an authored wall, metres. */
const WALL: number = 0.04;

/**
 * The build of a fridge-freezer. Walls, glass, doors and handles are authored. A wall
 * is foam between a steel skin of 0.6 mm and a polystyrene liner of 1 mm, and its
 * density is that of the three together.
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
  wall: WALL,
  door: 0.05,
  glass: 0.006,
  density:
    MATERIAL_DENSITIES.polyurethaneFoam +
    (MATERIAL_DENSITIES.steel * 0.0006) / WALL +
    (MATERIAL_DENSITIES.polystyrene * 0.001) / WALL,
  glassDensity: MATERIAL_DENSITIES.glass,
  handleDensity: MATERIAL_DENSITIES.aluminium,
  handle: { radius: 0.0125, length: 0.3, reach: 0.04, mount: 0.008 },
};
