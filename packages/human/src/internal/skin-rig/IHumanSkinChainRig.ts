import type {
  IAutoMovieHumanTongueMotion,
  IAutoMovieMeshMorphTarget,
  IAutoMovieSkinFloor,
} from "@automovie/interface";

import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanHelper } from "./IHumanHelper";
import type { IHumanSkinPiece } from "./IHumanSkinPiece";

/** A chain of links ready to take the surface that bends with it. */
export interface IHumanSkinChainRig {
  /** The links, each after its parent. */
  readonly helpers: readonly IHumanHelper[];

  /** The motions of the links by the channels. */
  readonly expressionJoints: readonly IHumanChannelMotion[];

  /** The floor that stops every pose of the links, or `null`. */
  readonly floor: IAutoMovieSkinFloor | null;

  /** The motions by the fields of a pose of the tongue. */
  readonly motions: readonly IAutoMovieHumanTongueMotion[];

  /** Thickness of the part, metres. */
  readonly thickness: number;

  /**
   * Weigh a surface.
   *
   * @returns Reads each link with a positive weight at a vertex and its weight, unnormalized.
   */
  readonly weigh: (
    surface: Pick<IHumanSkinPiece, "name" | "positions" | "indices">,
  ) => (vertex: number) => Iterable<readonly [string, number]>;

  /** Optional driven morph targets built for a surface bound to this chain. */
  readonly targets?: (
    surface: Pick<IHumanSkinPiece, "name" | "positions" | "indices">,
  ) => readonly IAutoMovieMeshMorphTarget[];
}
