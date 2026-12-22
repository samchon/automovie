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
    /** Optional signed half-span in metres along the bar axis (`+X`) when grip position is unpinned. */
    readonly maxAlong?: number;
  }
  | { readonly kind: "precisionRound" }
  | {
    readonly kind: "ball";
    readonly seedRotation: Rotation;
  };
