import type { AutoMovieArchetypeBarHospitality } from "../../../templates/props/AutoMovieArchetypeBarHospitality";

export const BAR_HOSPITALITY_COLORS: Readonly<{
  tamper: Readonly<Record<AutoMovieArchetypeBarHospitality.TamperColored, string>>;
  espressoMachine: Readonly<Record<AutoMovieArchetypeBarHospitality.EspressoColored, string>>;
}> = {
  tamper: { tamperFace: "#d8d8da", tamperKnob: "#24272c" },
  espressoMachine: {
    tamperFace: "#d8d8da",
    tamperKnob: "#24272c",
    body: "#b9bec4",
    dark: "#24272c",
    bright: "#d8d8da",
    filter: "#8a8d91",
    button: "#e05a3a",
  },
};
