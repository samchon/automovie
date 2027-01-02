import type { AutoMovieArchetypeHairClip } from "../../../../templates/props/AutoMovieArchetypeHairClip";

export const HAIR_CLIP_REFERENCE: {
  readonly clawClip: Omit<AutoMovieArchetypeHairClip.IClawParams, "kind" | "location" | "id">;
  readonly bobbyPin: Omit<AutoMovieArchetypeHairClip.IBobbyParams, "kind" | "location" | "id">;
  readonly headband: Omit<AutoMovieArchetypeHairClip.IHeadbandParams, "kind" | "location" | "id">;
} = {
  clawClip: {
    width: 0.07,
    height: 0.04,
    depth: 0.04,
    thickness: 0.004,
    jawAngle: 25,
    mass: 0.015,
  },
  bobbyPin: {
    width: 0.006,
    length: 0.05,
    thickness: 0.001,
    mass: 0.0005,
  },
  headband: {
    width: 0.135,
    height: 0.115,
    thickness: 0.008,
    mass: 0.02,
  },
};
