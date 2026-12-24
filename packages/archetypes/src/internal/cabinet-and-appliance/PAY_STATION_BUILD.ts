import type { AutoMovieArchetypePayStation } from "../../models/architecture/structure/AutoMovieArchetypePayStation";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";

/**
 * The build of a parking pay station. Its controls and where they stand on the
 * head are authored.
 *
 * @reference Parkeon/Flowbird, StradaPAL installation manual, p. 11,
 *   https://us.support.flowbird.group/hc/en-us/article_attachments/13368519985939:
 *   the 90 mm spacer and the 475 x 226 x 379 mm top.
 */
export const PAY_STATION_BUILD: AutoMovieArchetypePayStation.IBuild = {
  cabinetColor: "#2b5797",
  displayColor: "#26332c",
  buttonColor: "#c9ccd0",
  density: 400,
  fittingDensity: MATERIAL_DENSITIES.abs,
  spacer: 0.09,
  head: { width: 0.475, height: 0.226, depth: 0.379 },
  pocket: 0.1,
  display: { x: -0.12, y: 0.045, width: 0.16, height: 0.08, recess: 0.005 },
  button: { radius: 0.012, proud: 0.004, travel: 0.002 },
  buttons: {
    keyPlus: { x: 0.03, y: 0.065 },
    keyMinus: { x: 0.07, y: 0.065 },
    keyCancel: { x: 0.03, y: 0.025 },
    keyOk: { x: 0.07, y: 0.025 },
  },
  slots: {
    coinSlot: { x: 0.16, y: 0.06, width: 0.004, height: 0.03 },
    cardReader: { x: 0.16, y: -0.02, width: 0.09, height: 0.006 },
    ticket: { x: -0.12, y: -0.055, width: 0.085, height: 0.03 },
  },
};
