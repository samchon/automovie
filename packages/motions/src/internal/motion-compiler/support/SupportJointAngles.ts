import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** The clinical angles a posture states, degrees; an angle it leaves out is undefined. */
export type SupportJointAngles = Partial<
  Record<
    AutoMovieHumanoidBone,
    readonly [number | undefined, number | undefined, number | undefined]
  >
>;
