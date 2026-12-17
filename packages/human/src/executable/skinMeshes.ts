import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
} from "@automovie/interface";

/** The archive's body, eyes and oral pieces in publication order. */
export function skinMeshes(
  skin: IAutoMovieHumanPreparedSkin,
): IAutoMovieMesh[] {
  return [
    skin.bodyMesh,
    ...skin.eyeMeshes.map((eye) => eye.mesh),
    ...skin.mouthMeshes.map((part) => part.mesh),
  ];
}
