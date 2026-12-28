import type {
  IAutoMovieDisplaceSurface,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSubdivisionSurface,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { missGeometry } from "../geometry-result/missGeometry";

/**
 * Displace a subdivided surface along its normals by one height per vertex,
 * the relief that is finer than a cage can carry, such as an engraved groove
 * or a tendon's ridge.
 *
 * Each vertex moves by its height, metres, outward when positive, along its
 * limit normal, or the normalized mean of its distinct normals where a crease
 * or boundary gives it several; its limit position and its refined control
 * position move alike. Each normal then turns by the change the displacement
 * makes to the mesh's area-weighted normal there: `n + D / |D| - M / |M|`,
 * normalized, where `M` sums the area vectors of the quads that use the
 * normal before the displacement and `D` after it. This is a discrete form of
 * Blinn's (1978) perturbed normal: it adds the tilt the height's slope makes,
 * keeps the exact limit normal wherever every quad around a normal is
 * undisplaced, and agrees with the displaced shape to the mesh's resolution,
 * so relief narrower than about two faces of the subdivided mesh aliases and
 * belongs at a finer level. The orientation check is local to each normal
 * group's aggregate area; it does not certify every face orientation or
 * global absence of self-intersections. The heights usually come from a field
 * evaluated at each vertex's `locateSurfaceVertices` location, which depends
 * on no pose, so a posed surface takes the same heights.
 *
 * @param props.surface The subdivided surface, only read; the result shares
 *   its topology, UV and parameter arrays.
 * @param props.heights One height per vertex, metres, finite, positive
 *   outward.
 * @returns The displaced surface: new positions, limit positions and normals
 *   over the same topology. Errors beside it name a wrong count of heights,
 *   whose missing ones count as zero, vertices whose normals cancel out, which
 *   stay in place, and normals whose quads are turned over or pressed flat,
 *   which take the direction of the displaced quads.
 */
export function displaceSurface(
  props: IAutoMovieDisplaceSurface.IProps,
): IAutoMovieResult<IAutoMovieSubdivisionSurface, IAutoMovieGeometryError> {
  const { surface, heights }: typeof props = props;
  const errors: IAutoMovieGeometryError[] = [];
  const vertices: number = surface.limitPositions.length / 3;
  if (heights.length !== vertices)
    errors.push(
      missGeometry("surface", `displacement needs ${vertices} heights, one per vertex`, {
        path: "$input.heights",
        value: heights.length,
        expected: "One height for each vertex; a vertex without one stays in place.",
        fix: "State one height for each vertex of the surface.",
      }),
    );
  const normalCount: number = surface.normals.length / 3;
  // each vertex's direction: the sum of its distinct normals, normalized
  const counted: Int32Array = new Int32Array(normalCount).fill(-1);
  const direction: Float64Array = new Float64Array(3 * vertices);
  for (let c: number = 0; c < surface.faces.length; ++c) {
    const v: number = surface.faces[c]!;
    const n: number = surface.normalFaces[c]!;
    if (counted[n] === v) continue;
    counted[n] = v;
    for (let a: number = 0; a < 3; ++a)
      direction[3 * v + a]! += surface.normals[3 * n + a]!;
  }
  const limitPositions: number[] = surface.limitPositions.slice();
  const positions: number[] = surface.positions.slice();
  // Vertices whose normals add up to nothing, so no direction is outward.
  const still: number[] = [];
  const movedFlag: Uint8Array = new Uint8Array(vertices);
  let anyMoved: boolean = false;
  for (let v: number = 0; v < vertices; ++v) {
    const h: number = heights[v] ?? 0;
    if (h === 0) continue;
    const x: number = direction[3 * v]!;
    const y: number = direction[3 * v + 1]!;
    const z: number = direction[3 * v + 2]!;
    const long: number = hypotBinary64(x, y, z);
    if (long === 0) {
      still.push(v);
      continue;
    }
    movedFlag[v] = 1;
    anyMoved = true;
    const scale: number = h / long;
    limitPositions[3 * v]! += x * scale;
    limitPositions[3 * v + 1]! += y * scale;
    limitPositions[3 * v + 2]! += z * scale;
    positions[3 * v]! += x * scale;
    positions[3 * v + 1]! += y * scale;
    positions[3 * v + 2]! += z * scale;
  }
  if (still.length !== 0)
    errors.push(
      missGeometry(
        "surface",
        `the normals at ${still.length} vertices, the first of them ${still[0]}, cancel out; these vertices stay in place`,
        { path: "$input.surface.normals", value: still },
      ),
    );
  const normals: number[] = surface.normals.slice();
  if (!anyMoved) {
    const value: IAutoMovieSubdivisionSurface = {
      ...surface,
      positions,
      limitPositions,
      normals,
    };
    return errors.length === 0
      ? { success: true, value }
      : { success: false, value, errors };
  }
  // area vectors of the quads around each normal, before and after
  const before: Float64Array = new Float64Array(3 * normalCount);
  const after: Float64Array = new Float64Array(3 * normalCount);
  const initial: Float64Array = new Float64Array(3);
  const displaced: Float64Array = new Float64Array(3);
  function area(
    points: readonly number[],
    p0: number,
    p1: number,
    p2: number,
    p3: number,
    out: Float64Array,
  ): void {
    const ax: number = points[p2]! - points[p0]!;
    const ay: number = points[p2 + 1]! - points[p0 + 1]!;
    const az: number = points[p2 + 2]! - points[p0 + 2]!;
    const bx: number = points[p3]! - points[p1]!;
    const by: number = points[p3 + 1]! - points[p1 + 1]!;
    const bz: number = points[p3 + 2]! - points[p1 + 2]!;
    out[0] = ay * bz - az * by;
    out[1] = az * bx - ax * bz;
    out[2] = ax * by - ay * bx;
  }
  for (let f: number = 0; f < surface.faces.length; f += 4) {
    const v0: number = surface.faces[f]!;
    const v1: number = surface.faces[f + 1]!;
    const v2: number = surface.faces[f + 2]!;
    const v3: number = surface.faces[f + 3]!;
    const p0: number = 3 * v0;
    const p1: number = 3 * v1;
    const p2: number = 3 * v2;
    const p3: number = 3 * v3;
    const quadMoved: boolean =
      movedFlag[v0] === 1 ||
      movedFlag[v1] === 1 ||
      movedFlag[v2] === 1 ||
      movedFlag[v3] === 1;
    area(surface.limitPositions, p0, p1, p2, p3, initial);
    const ix: number = initial[0]!;
    const iy: number = initial[1]!;
    const iz: number = initial[2]!;
    if (!quadMoved) {
      for (let k: number = 0; k < 4; ++k) {
        const n: number = 3 * surface.normalFaces[f + k]!;
        before[n]! += ix;
        before[n + 1]! += iy;
        before[n + 2]! += iz;
        after[n]! += ix;
        after[n + 1]! += iy;
        after[n + 2]! += iz;
      }
      continue;
    }
    area(limitPositions, p0, p1, p2, p3, displaced);
    const dx0: number = displaced[0]!;
    const dy0: number = displaced[1]!;
    const dz0: number = displaced[2]!;
    for (let k: number = 0; k < 4; ++k) {
      const n: number = 3 * surface.normalFaces[f + k]!;
      before[n]! += ix;
      before[n + 1]! += iy;
      before[n + 2]! += iz;
      after[n]! += dx0;
      after[n + 1]! += dy0;
      after[n + 2]! += dz0;
    }
  }
  // Normals whose quads the displacement turns over or presses flat.
  const turned: number[] = [];
  for (let n: number = 0; n < normalCount; ++n) {
    const mx: number = before[3 * n]!;
    const my: number = before[3 * n + 1]!;
    const mz: number = before[3 * n + 2]!;
    const dx: number = after[3 * n]!;
    const dy: number = after[3 * n + 1]!;
    const dz: number = after[3 * n + 2]!;
    if (mx === dx && my === dy && mz === dz) continue;
    const m: number = hypotBinary64(mx, my, mz);
    const d: number = hypotBinary64(dx, dy, dz);
    if (mx * dx + my * dy + mz * dz > 0) {
      const x: number = surface.normals[3 * n]! + dx / d - mx / m;
      const y: number = surface.normals[3 * n + 1]! + dy / d - my / m;
      const z: number = surface.normals[3 * n + 2]! + dz / d - mz / m;
      const length: number = hypotBinary64(x, y, z);
      if (length > 0) {
        normals[3 * n] = x / length;
        normals[3 * n + 1] = y / length;
        normals[3 * n + 2] = z / length;
        continue;
      }
    }
    // The change of a normal means nothing here. The normal is that of the
    // displaced quads, or stays where they have no area.
    turned.push(n);
    if (d === 0) continue;
    normals[3 * n] = dx / d;
    normals[3 * n + 1] = dy / d;
    normals[3 * n + 2] = dz / d;
  }
  if (turned.length !== 0)
    errors.push(
      missGeometry(
        "surface",
        `displacement turns the surface over at ${turned.length} normals, the first of them ${turned[0]}`,
        {
          path: "$input.heights",
          value: turned,
          expected: "Heights that keep the quads around every normal on their side.",
          fix: "Lower the heights there, or divide the surface finer.",
        },
      ),
    );
  const value: IAutoMovieSubdivisionSurface = {
    ...surface,
    positions,
    limitPositions,
    normals,
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
