import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";

const TAMPER = { tamperFace: "#d8d8da", tamperKnob: "#24272c" } as const;

/** Authored colors of a tamper and an espresso machine; none was matched to a product. */
export const BAR_HOSPITALITY_COLORS: Readonly<AutoMovieArchetypeBarHospitality.IColors> = {
  tamper: TAMPER,
  espressoMachine: {
    ...TAMPER,
    body: "#b9bec4",
    dark: "#24272c",
    bright: "#d8d8da",
    filter: "#8a8d91",
    button: "#e05a3a",
  },
};
