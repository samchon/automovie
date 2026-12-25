import type {
  IAutoMovieMesh,
  IAutoMovieRevolveProfile,
  IAutoMovieVector2,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { meshOf } from "./meshOf";

/**
 * Keep a full meridian per sector, including the last UV seam and all pole
 * copies, so that a corner is found by its sector and its place on the profile. The angle
 * evaluation and diagonal of each quad are part of their stored geometry.
 */
export function revolveMeridians(
  props: IAutoMovieRevolveProfile.IProps,
): IAutoMovieMesh {
  if (props.profile.length < 2)
    throw new Error("revolve profile needs at least two points");
  if (!Number.isSafeInteger(props.segments) || props.segments < 3)
    throw new Error("revolve segments must be a safe integer >= 3");
  if (3 * (props.segments + 1) * props.profile.length > 0xffff_ffff ||
      6 * props.segments * (props.profile.length - 1) > 0xffff_ffff)
    throw new Error("revolve meridians exceed packed mesh capacity");
  props.profile.forEach(
    (point: IAutoMovieVector2, index: number): void => {
      if (point.x < 0)
        throw new Error(`revolve profile[${index}] radius must be >= 0`);
      // Own circumference multiplication can overflow binary64 on huge radii.
      if (2 * Math.PI * point.x === Infinity)
        throw new Error(`revolve profile[${index}] requires representable circumference`);
    },
  );
  const meridian: number[] = [0];
  for (let index: number = 1; index < props.profile.length; ++index)
    meridian.push(
      meridian[index - 1]! +
        hypotBinary64(
          props.profile[index]!.x - props.profile[index - 1]!.x,
          props.profile[index]!.y - props.profile[index - 1]!.y,
        ),
    );
  // Own cumulative meridian arc length can overflow binary64.
  if (meridian[meridian.length - 1] === Infinity)
    throw new Error("revolve meridian length must be representable");
  const positions: number[] = [];
  const uvs: number[] = [];
  for (let segment: number = 0; segment <= props.segments; ++segment) {
    const angle: number = (segment / props.segments) * Math.PI * 2;
    const cosine: number = cosBinary64(angle);
    const sine: number = sinBinary64(angle);
    const chartAngle: number = Math.PI * 2 - angle;
    props.profile.forEach((point: IAutoMovieVector2, index: number): void => {
      positions.push(point.x * cosine, point.y, point.x * sine);
      uvs.push(chartAngle * point.x, meridian[index]!);
    });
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
    (point: IAutoMovieVector2, index: number): number[] =>
      point.x === 0
        ? Array.from(
            { length: props.segments + 1 },
            (_: unknown, segment: number): number => segment * count + index,
          )
        : [index, props.segments * count + index],
  );
  const mesh: IAutoMovieMesh = meshOf(positions, indices, uvs, normalGroups);
  // Own normal computation can overflow binary64 on extreme coordinates.
  if (mesh.normals!.some((n: number): boolean => Math.abs(n) === Infinity))
    throw new Error("revolve normals must be representable");
  return mesh;
}
