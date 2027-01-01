import type { AutoMovieArchetypeBarHospitality } from "../../../templates/props/AutoMovieArchetypeBarHospitality";

export const BAR_HOSPITALITY_REFERENCE: Readonly<{
  cocktailShaker: Readonly<Record<AutoMovieArchetypeBarHospitality.ShakerDimension, number>>;
  shakerCap: Readonly<Record<AutoMovieArchetypeBarHospitality.ShakerCapDimension, number>>;
  espressoMachine: Readonly<Record<AutoMovieArchetypeBarHospitality.EspressoDimension, number>>;
  tamper: Readonly<Record<AutoMovieArchetypeBarHospitality.TamperDimension, number>>;
}> = {
  cocktailShaker: {
    baseDiameter: 0.065,
    tinDiameter: 0.09,
    tinHeight: 0.14,
    wallThickness: 0.001,
    neckDiameter: 0.042,
    shoulderHeight: 0.045,
    neckHeight: 0.02,
    mass: 0.26,
  },
  shakerCap: { wallThickness: 0.001, neckDiameter: 0.042, neckHeight: 0.02, capHeight: 0.035, mass: 0.04 },
  espressoMachine: {
    width: 0.34,
    depth: 0.4,
    height: 0.42,
    plinthHeight: 0.06,
    columnDepth: 0.16,
    headHeight: 0.11,
    groupDiameter: 0.075,
    groupDrop: 0.03,
    basketHeight: 0.035,
    handleLength: 0.16,
    handleDiameter: 0.028,
    trayDepth: 0.18,
    trayHeight: 0.02,
    wandDiameter: 0.012,
    wandLength: 0.14,
    buttonDiameter: 0.025,
    buttonTravel: 0.004,
    tamperDiameter: 0.058,
    tamperHeight: 0.08,
    mass: 12,
  },
  tamper: { tamperDiameter: 0.058, tamperHeight: 0.08, mass: 0.5 },
};
