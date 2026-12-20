import type {
  IAutoMoviePropBox,
  IAutoMovieServiceNode,
} from "@automovie/interface";

/** Translate a node maintenance envelope to world metres. */
export function serviceMaintenanceBounds(
  node: IAutoMovieServiceNode,
): IAutoMoviePropBox | null {
  return node.maintenance === null
    ? null
    : {
        min: {
          x: node.position.x + node.maintenance.min.x,
          y: node.position.y + node.maintenance.min.y,
          z: node.position.z + node.maintenance.min.z,
        },
        max: {
          x: node.position.x + node.maintenance.max.x,
          y: node.position.y + node.maintenance.max.y,
          z: node.position.z + node.maintenance.max.z,
        },
      };
}
