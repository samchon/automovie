import type {
  IAutoMovieMesh,
  IAutoMovieRevolveProfile,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";
import { meshOf } from "./meshOf";

const SIN_COS: Float64Array = new Float64Array(2);

/**
 * Keep a full meridian per sector, including the last UV seam and all pole
 * copies, so that a corner is found by its sector and its place on the profile. The angle
 * evaluation and diagonal of each quad are part of their stored geometry.
 */
export function revolveMeridians(
  props: IAutoMovieRevolveProfile.IProps,
): IAutoMovieMesh {
  const profile: readonly IAutoMovieVector2[] = props.profile;
  const count: number = profile.length;
  const segments: number = props.segments;
  if (count < 2)
    throw new Error("revolve profile needs at least two points");
  if (!Number.isSafeInteger(segments) || segments < 3)
    throw new Error("revolve segments must be a safe integer >= 3");
  const vertexCount: number = (segments + 1) * count;
  const indexCount: number = 6 * segments * (count - 1);
  if (3 * vertexCount > 0xffff_ffff || indexCount > 0xffff_ffff)
    throw new Error("revolve meridians exceed packed mesh capacity");
  const px: Float64Array = new Float64Array(count);
  const py: Float64Array = new Float64Array(count);
  for (let index: number = 0; index < count; ++index) {
    const point: IAutoMovieVector2 = profile[index]!;
    const x: number = point.x;
    if (x < 0)
      throw new Error(`revolve profile[${index}] radius must be >= 0`);
    // Own circumference multiplication can overflow binary64 on huge radii.
    if (2 * Math.PI * x === Infinity)
      throw new Error(`revolve profile[${index}] requires representable circumference`);
    px[index] = x;
    py[index] = point.y;
  }
  const meridian: Float64Array = new Float64Array(count);
  for (let index: number = 1; index < count; ++index)
    meridian[index] =
      meridian[index - 1]! +
      hypotBinary64(px[index]! - px[index - 1]!, py[index]! - py[index - 1]!);
  // Own cumulative meridian arc length can overflow binary64.
  if (meridian[count - 1] === Infinity)
    throw new Error("revolve meridian length must be representable");
  const positions: number[] = new Array<number>(3 * vertexCount);
  const uvs: number[] = new Array<number>(2 * vertexCount);
  let posWrite: number = 0;
  let uvWrite: number = 0;
  const twoPi: number = Math.PI * 2;
  for (let segment: number = 0; segment <= segments; ++segment) {
    const angle: number = (segment / segments) * twoPi;
    writeSineCosine(angle, SIN_COS, 0);
    const sine: number = SIN_COS[0]!;
    const cosine: number = SIN_COS[1]!;
    const chartAngle: number = twoPi - angle;
    for (let index: number = 0; index < count; ++index) {
      const r: number = px[index]!;
      positions[posWrite++] = r * cosine;
      positions[posWrite++] = py[index]!;
      positions[posWrite++] = r * sine;
      uvs[uvWrite++] = chartAngle * r;
      uvs[uvWrite++] = meridian[index]!;
    }
  }
  const indices: number[] = new Array<number>(indexCount);
  let idxWrite: number = 0;
  for (let segment: number = 0; segment < segments; ++segment)
    for (let point: number = 0; point + 1 < count; ++point) {
      const current: number = segment * count + point;
      const next: number = current + count;
      indices[idxWrite++] = current;
      indices[idxWrite++] = current + 1;
      indices[idxWrite++] = next;
      indices[idxWrite++] = current + 1;
      indices[idxWrite++] = next + 1;
      indices[idxWrite++] = next;
    }
  const normalGroups: number[][] = new Array<number[]>(count);
  for (let index: number = 0; index < count; ++index) {
    if (px[index] === 0) {
      const group: number[] = new Array<number>(segments + 1);
      for (let segment: number = 0; segment <= segments; ++segment)
        group[segment] = segment * count + index;
      normalGroups[index] = group;
    } else {
      normalGroups[index] = [index, segments * count + index];
    }
  }
  const mesh: IAutoMovieMesh = meshOf(positions, indices, uvs, normalGroups);
  // Own normal computation can overflow binary64 on extreme coordinates.
  if (mesh.normals!.some((n: number): boolean => Math.abs(n) === Infinity))
    throw new Error("revolve normals must be representable");
  return mesh;
}
