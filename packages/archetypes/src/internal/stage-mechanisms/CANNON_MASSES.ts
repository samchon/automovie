import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { FIELD_GUN_CARRIAGE } from "../firearm-geometry/FIELD_GUN_CARRIAGE";
import { FIELD_GUN_TUBE } from "../firearm-geometry/FIELD_GUN_TUBE";
import { CANNON_FIGURES } from "./CANNON_FIGURES";

/**
 * Published component masses in kilograms, before any change of build.
 *
 * The Ordnance Manual gives the field carriage without its two wheels.
 * Griffiths includes the trucks in the naval carriage's 13 cwt 3 qr.
 */
export const CANNON_MASSES = {
  fieldGun: sum<never>(
    sum<never>(FIELD_GUN_TUBE.mass, FIELD_GUN_CARRIAGE.mass),
    scaled<never>(2, FIELD_GUN_CARRIAGE.wheelMass),
  ),
  navalGun: sum<never>(CANNON_FIGURES.navalGun.piece, CANNON_FIGURES.navalGun.carriage),
} as const;
