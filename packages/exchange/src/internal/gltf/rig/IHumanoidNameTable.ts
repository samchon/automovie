import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** One rig convention's joint names. */
export interface IHumanoidNameTable {
  /** Convention name. The later name in code-unit order wins an equal match. */
  name: string;

  /**
   * The bone a joint name stands for under this convention.
   *
   * @param name Name as authored.
   * @param canonical The same name from `canonicalBoneName`.
   */
  boneOf(name: string, canonical: string): AutoMovieHumanoidBone | undefined;

  /** Whether the table counts only when it names every required bone. */
  complete?: true;
}
