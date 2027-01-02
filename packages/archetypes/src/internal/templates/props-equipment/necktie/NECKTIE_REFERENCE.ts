import type { AutoMovieArchetypeNecktie } from "../../../../templates/props/AutoMovieArchetypeNecktie";

export const NECKTIE_REFERENCE: {
  readonly necktie: Omit<AutoMovieArchetypeNecktie.INecktieParams, "kind" | "location" | "id">;
  readonly bowtie: Omit<AutoMovieArchetypeNecktie.IBowtieParams, "kind" | "location" | "id">;
} = {
  necktie: {
    length: 0.55,
    bladeWidth: 0.08,
    tailWidth: 0.045,
    knotDrop: 0.08,
    knotSize: 0.05,
    collarRadius: 0.065,
    thickness: 0.002,
    mass: 0.06,
  },
  bowtie: {
    wingSpan: 0.12,
    wingHeight: 0.06,
    knotSize: 0.025,
    collarRadius: 0.065,
    thickness: 0.004,
    mass: 0.03,
  },
};
