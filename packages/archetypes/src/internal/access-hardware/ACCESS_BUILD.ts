import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { KEY_BLADE_CORNERS } from "../device-parts/KEY_BLADE_CORNERS";

/**
 * The proportions of the hardware where its author gives none. They are
 * estimates that an author can state over.
 */
export const ACCESS_BUILD: Readonly<AutoMovieArchetypeAccessHardware.IBuild> = {
  cardCorner: 0.06,
  cardPinch: 0.8,
  cardTap: 0.2,
  bowCorner: 0.35,
  bowHole: 0.17,
  bowHolePlace: 0.25,
  gripPlace: 0.2,
  blade: KEY_BLADE_CORNERS,
  keyHeight: 0.2,
  keyBevel: 0.04,
  readerWidth: 0.8,
  readerHeight: 0.1,
  readerBevel: 0.02,
  housingBevel: 0.15,
  plateBevel: 0.2,
  collarOuter: 1.3,
  collarInner: 1.06,
  collarHeight: 0.4,
};
