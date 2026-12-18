import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** Source bones a target lacks and the bones that take their rotation over. */
export interface IAbsentBones {
  /** Bones folded away, each after its parent. */
  absent: ReadonlySet<AutoMovieHumanoidBone>;

  /** Remaining bones directly below an absent one on the source. */
  heirs: ReadonlySet<AutoMovieHumanoidBone>;

  /** Bones both rigs need, in code-unit order. */
  required: AutoMovieHumanoidBone[];
}
