import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** Keep the palm side-on through release and turn it in the follow-through. */
export const CHEST_PASS_PALMS: Readonly<Record<AutoMovieHumanSide, Readonly<Record<"push" | "follow", IAutoMovieQuaternion>>>> = {
  left: {
    push: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    follow: { x: 0.5, y: 0, z: 0.5, w: Math.SQRT1_2 },
  },
  right: {
    push: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
    follow: { x: 0.5, y: 0, z: -0.5, w: Math.SQRT1_2 },
  },
};
