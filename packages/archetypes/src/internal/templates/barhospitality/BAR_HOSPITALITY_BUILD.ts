import type { AutoMovieArchetypeBarHospitality } from "../../../templates/props/AutoMovieArchetypeBarHospitality";
import { BAR_HOSPITALITY_TAMPER_BUILD } from "./BAR_HOSPITALITY_TAMPER_BUILD";

export const BAR_HOSPITALITY_BUILD: Readonly<{
  cocktailShaker: AutoMovieArchetypeBarHospitality.IShakerBuild;
  shakerCap: AutoMovieArchetypeBarHospitality.IShakerCapBuild;
  espressoMachine: AutoMovieArchetypeBarHospitality.IEspressoBuild;
  tamper: AutoMovieArchetypeBarHospitality.ITamperBuild;
}> = {
  cocktailShaker: { shoulderTurn: 0.25, holeRows: [-0.5, 0, 0.5], hole: 0.13 },
  shakerCap: { straight: 0.8, crown: 0.75 },
  espressoMachine: {
    ...BAR_HOSPITALITY_TAMPER_BUILD,
    portafilterTurn: 45,
    wandSwing: 60,
    cupRoom: 0.07,
    gripStart: 1.3,
    cupOuter: 0.9,
    cupInner: 0.78,
    cupHeight: 0.65,
    basketFoot: { wide: 0.8, high: 0.12 },
    portafilterNeck: { thick: 0.4, from: 0.85 },
    spoutPlace: 0.4,
    spoutLength: 0.25,
    spoutRadius: 0.1,
    trayWidth: 0.8,
    gridHeight: 0.3,
    slots: [-0.42, -0.3, -0.18, -0.06, 0.06, 0.18, 0.3, 0.42],
    slotWidth: 0.06,
    slotLength: 0.8,
    wandPlace: 0.35,
    wandBend: 0.25,
    wandBall: 1.5,
    buttonStand: 2,
  },
  tamper: BAR_HOSPITALITY_TAMPER_BUILD,
};
