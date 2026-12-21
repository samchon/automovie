import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion as Rotation,
} from "@automovie/interface";

export type CoupledGripManifold =
  | { readonly kind: "fixed" }
  | { readonly kind: "half"; readonly diameter?: number }
  | {
    readonly kind: "opposed";
    readonly side: AutoMovieHumanSide;
    readonly baseRotation: Rotation;
    readonly diameter?: number;
  }
  | {
    readonly kind: "round";
    readonly diameter: number;
    readonly includeAxial: boolean;
  }
  | { readonly kind: "precisionRound" }
  | {
    readonly kind: "ball";
    readonly seedRotation: Rotation;
  };
