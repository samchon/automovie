import type { AutoMovieArchetypeHandFan } from "../../../../templates/props/AutoMovieArchetypeHandFan";

export const HAND_FAN_REFERENCE: {
  readonly folding: Omit<AutoMovieArchetypeHandFan.IFoldingParams, "kind" | "location" | "id">;
  readonly paddle: Omit<AutoMovieArchetypeHandFan.IPaddleParams, "kind" | "location" | "id">;
} = {
  folding: {
    ribs: 21,
    radius: 0.23,
    ribWidth: 0.014,
    leafWidth: 0.036,
    thickness: 0.001,
    openAngle: 150,
    mass: 0.05,
  },
  paddle: {
    handleLength: 0.12,
    handleDiameter: 0.018,
    bladeRadius: 0.11,
    thickness: 0.003,
    mass: 0.06,
  },
};
