import type {
  IAutoMovieHelperPose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/** One pose of a skin, resolved to plain data. */
export interface ISkinKeyRequest {
  /** The pose's bones. */
  readonly bones: readonly IAutoMovieResolvedBone[];

  /** The pose's helper joints. Absent for a pose of links, which holds them all. */
  readonly helpers?: readonly IAutoMovieHelperPose[] | undefined;

  /** The weight that the pose gives each of the mesh's targets. */
  readonly driven: readonly (number | undefined)[];

  /**
   * Those weights with the ones that the face sets. Absent when the face moves
   * none of the mesh's targets.
   */
  readonly resolved?: readonly (number | undefined)[];
}
