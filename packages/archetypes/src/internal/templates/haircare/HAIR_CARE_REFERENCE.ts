import type { AutoMovieArchetypeHairCare } from "../../../templates/props/AutoMovieArchetypeHairCare";

export const HAIR_CARE_REFERENCE: Readonly<{
  hairbrush: Readonly<Record<AutoMovieArchetypeHairCare.PaddleDimension, number>> & { readonly head: "paddle" };
  round: Readonly<Record<AutoMovieArchetypeHairCare.RoundBrushDimension, number>> & { readonly head: "round" };
  hairdryer: Readonly<Record<AutoMovieArchetypeHairCare.DryerDimension, number>>;
}> = {
  hairbrush: { head: "paddle", handleLength: 0.0986, handleWidth: 0.032, handleThickness: 0.018, headLength: 0.13, headWidth: 0.0762, headThickness: 0.018, bristleLength: 0.014, mass: 0.12 },
  round: { head: "round", handleLength: 0.12, handleWidth: 0.028, handleThickness: 0.022, headLength: 0.12, headWidth: 0.043, bristleLength: 0.012, mass: 0.09 },
  hairdryer: { bodyDiameter: 0.09, bodyLength: 0.19, nozzleDiameter: 0.055, nozzleLength: 0.05, handleLength: 0.13, handleWidth: 0.032, handleDepth: 0.038, switchTravel: 0.008, mass: 0.55 },
};
