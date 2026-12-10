import type { IAutoMovieMorphTargetDriver } from "@automovie/interface";

/**
 * One joint-driven corrective over only the vertices it moves, as a glTF sparse
 * accessor stores a morph target: strictly increasing vertex `indices` and one
 * delta triple per index.
 */
export interface IHumanSkinCorrective {
  /** Target name, unique within the skin. */
  name: string;

  /** Moved vertices, strictly increasing. */
  indices: number[];

  /** Position deltas in metres, one triple per entry of `indices`. */
  positions: number[];

  /** Normal deltas, one triple per entry of `indices`; `null` for none. */
  normals: number[] | null;

  /** The pose angle that sets the weight. */
  driver: IAutoMovieMorphTargetDriver;
}
