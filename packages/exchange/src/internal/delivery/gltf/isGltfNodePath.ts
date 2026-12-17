import type {
  IAutoMovieExportSource,
  IAutoMovieNodeChannel,
} from "@automovie/interface";

/** Only these paths may address properties on a glTF node. */
export function isGltfNodePath(
  path: IAutoMovieExportSource.IChannel["path"],
): path is IAutoMovieNodeChannel["path"] {
  return path === "translation" ||
    path === "rotation" ||
    path === "scale" ||
    path === "weights";
}
