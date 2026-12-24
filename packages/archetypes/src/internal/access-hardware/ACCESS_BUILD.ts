import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { KEY_BLADE_CORNERS } from "../device-parts/KEY_BLADE_CORNERS";

/** Authored proportions of the hardware where its author gives none. */
export const ACCESS_BUILD: Readonly<AutoMovieArchetypeAccessHardware.IBuild> = {
  bowColor: "#c8a24a",
  bladeColor: "#b9bcc2",
  cardCorner: 0.06,
  cardColor: "#e8e8e8",
  housingColor: "#3a3d42",
  readerColor: "#15171a",
  keyColor: "#c9ccd0",
  enterColor: "#4f9a5b",
  plateColor: "#d8d5cc",
  collarColor: "#5b5f66",
  buttonColor: "#8a8f96",
  bowCorner: 0.35,
  bowHole: 0.17,
  bowHolePlace: 0.25,
  blade: KEY_BLADE_CORNERS,
  keyHeight: 0.2,
  readerWidth: 0.8,
  housingBevel: 0.15,
  plateBevel: 0.2,
  collarOuter: 1.3,
  collarInner: 1.06,
  collarHeight: 0.4,
};
