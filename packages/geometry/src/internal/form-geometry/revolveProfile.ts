import type {
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieResult,
  IAutoMovieRevolveProfile,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { meshOf } from "../mesh-building/meshOf";
import type { IFormBudget } from "./IFormBudget";
import type { ITurnedPoint } from "./ITurnedPoint";
import { finishFormMesh } from "./finishFormMesh";
import { formCapacityFailure } from "./formCapacityFailure";
import { formDirections } from "./formDirections";

// Manifold 84d02588223e1a9a19b458c10b9eed397f96ee1e,
// src/constructors.cpp:307-440. Use local Y as the axis, keep open rims,
// duplicate the UV seam only and emit one fan triangle per pole sector.
/**
 * Revolve a meridian around Y in profile order with one vertex per pole.
 *
 * @reference [Manifold](https://github.com/elalish/manifold): the revolution of a
 * profile
 */
export function revolveProfile(
  { profile, segments }: Omit<IAutoMovieRevolveProfile.IProps, "profile"> & { readonly profile: readonly ITurnedPoint[] },
  budget: IFormBudget,
): IAutoMovieResult<IAutoMovieMesh, IAutoMovieGeometryError, null> {
  if (!Number.isSafeInteger(segments) || segments < 3)
    return refuseGeometry("surface", "Revolution requires at least three whole sectors.", {
      path: "$input.segments", value: segments,
    });
  if (profile.length < 2)
    return refuseGeometry("surface", "Revolution requires at least two meridian points.", {
      path: "$input.profile", value: profile.length,
    });
  let vertices: number = 0;
  let triangles: number = 0;
  for (const [i, point] of profile.entries()) {
    const previous: IAutoMovieVector2 | undefined = profile[i - 1];
    if (point.x < 0 || (previous && previous.x === point.x &&
      (point.x === 0 || previous.y === point.y)))
      return refuseGeometry("surface", "Meridian radii must be nonnegative and each edge must sweep a surface.", {
        path: `$input.profile[${i}]`, value: point,
      });
    vertices += point.x === 0 ? 1 : segments + 1;
    if (previous)
      triangles += previous.x === 0 || point.x === 0 ? segments : 2 * segments;
  }
  const failure: ReturnType<typeof formCapacityFailure> =
    formCapacityFailure(vertices, 3 * triangles, budget);
  if (failure) return failure;
  const directions: ReturnType<typeof formDirections> =
    formDirections({ from: 0, to: 360, segments }, "vertex");
  if (!directions.success) return directions;
  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const groups: number[][] = [];
  let length: number = 0;
  let prior: number = 0;
  for (const [i, point] of profile.entries()) {
    const previous: IAutoMovieVector2 | undefined = profile[i - 1];
    const base: number = positions.length / 3;
    if (previous)
      length += hypotBinary64(point.x - previous.x, point.y - previous.y);
    if (point.x === 0) {
      positions.push(0, point.y, 0);
      uvs.push(0, length);
    } else {
      const circumference: number = 2 * Math.PI * point.x;
      for (let k: number = 0; k <= segments; ++k) {
        const d: IAutoMovieVector2 = directions.value[k % segments]!;
        positions.push(point.x * d.x, point.y, (point.z ?? point.x) * d.y);
        uvs.push(circumference * ((segments - k) / segments), length);
      }
      groups.push([base, base + segments]);
    }
    if (previous)
      for (let k: number = 0; k < segments; ++k) {
        const a: number = previous.x === 0 ? prior : prior + k;
        const c: number = point.x === 0 ? base : base + k + 1;
        if (point.x !== 0) indices.push(a, c - 1, c);
        if (previous.x !== 0) indices.push(a, c, a + 1);
      }
    prior = base;
  }
  return finishFormMesh(meshOf(positions, indices, uvs, groups));
}
