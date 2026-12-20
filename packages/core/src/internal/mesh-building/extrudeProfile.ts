import { AutoMovieGeometryMeshBuildingOperations } from "@automovie/geometry";
import type {
  IAutoMovieExtrudeProfile,
  IAutoMovieMesh,
  IAutoMovieProfilePoint,
} from "@automovie/interface";

import { positive } from "../geometry-admission/positive";

import { profileHull } from "./profileHull";

const meshOf = AutoMovieGeometryMeshBuildingOperations.meshOf;

export function extrudeProfile(
  props: IAutoMovieExtrudeProfile.IProps,
): IAutoMovieMesh {
  positive(props.depth, "extrusion depth");
  const profile: IAutoMovieProfilePoint[] = profileHull(props.profile);
  const half: number = props.depth / 2;
  const positions: number[] = [];
  for (const point of profile) positions.push(point.x, point.y, half);
  for (const point of profile) positions.push(point.x, point.y, -half);
  const count: number = profile.length;
  const indices: number[] = [];
  for (let index: number = 1; index + 1 < count; ++index) {
    indices.push(0, index, index + 1);
    indices.push(count, count + index + 1, count + index);
  }
  for (let index: number = 0; index < count; ++index) {
    const next: number = (index + 1) % count;
    indices.push(index, count + index, next);
    indices.push(next, count + index, count + next);
  }
  return meshOf(positions, indices);
}
