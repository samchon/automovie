import { AutoMovieGeometryMeshBuildingOperations } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieProfilePoint,
  IAutoMovieRevolveProfile,
} from "@automovie/interface";

import { countAtLeast } from "../form-check/countAtLeast";

const meshOf = AutoMovieGeometryMeshBuildingOperations.meshOf;

export function revolveProfile(
  props: IAutoMovieRevolveProfile.IProps,
): IAutoMovieMesh {
  if (props.profile.length < 2)
    throw new Error("revolve profile needs at least two points");
  countAtLeast(props.segments, 3, "revolve segments");
  props.profile.forEach(
    (point: IAutoMovieProfilePoint, index: number): void => {
      if (point.x < 0)
        throw new Error(`revolve profile[${index}] radius must be >= 0`);
    },
  );
  const meridian: number[] = [0];
  for (let index: number = 1; index < props.profile.length; ++index)
    meridian.push(
      meridian[index - 1]! +
        Math.hypot(
          props.profile[index]!.x - props.profile[index - 1]!.x,
          props.profile[index]!.y - props.profile[index - 1]!.y,
        ),
    );
  const positions: number[] = [];
  const uvs: number[] = [];
  for (let segment: number = 0; segment <= props.segments; ++segment) {
    const angle: number = (segment / props.segments) * Math.PI * 2;
    const cosine: number = Math.cos(angle);
    const sine: number = Math.sin(angle);
    const chartAngle: number = Math.PI * 2 - angle;
    props.profile.forEach(
      (point: IAutoMovieProfilePoint, index: number): void => {
        positions.push(point.x * cosine, point.y, point.x * sine);
        uvs.push(chartAngle * point.x, meridian[index]!);
      },
    );
  }
  const count: number = props.profile.length;
  const indices: number[] = [];
  for (let segment: number = 0; segment < props.segments; ++segment)
    for (let point: number = 0; point + 1 < count; ++point) {
      const current: number = segment * count + point;
      const next: number = current + count;
      indices.push(current, current + 1, next);
      indices.push(current + 1, next + 1, next);
    }
  const normalGroups: number[][] = props.profile.map(
    (point: IAutoMovieProfilePoint, index: number): number[] =>
      point.x === 0
        ? Array.from(
            { length: props.segments + 1 },
            (_: unknown, segment: number): number => segment * count + index,
          )
        : [index, props.segments * count + index],
  );
  return meshOf(positions, indices, uvs, normalGroups);
}
