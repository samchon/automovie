import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type { IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import { prepareHumanSkinContours } from "../../internal/garment-wearer/prepareHumanSkinContours";

/**
 * Intersect the posed skin with the sagittal plane carried by the pelvis.
 * Measure from the hip origin along the forward and up axes of its neutral
 * frame. The two envelopes may belong to different faces in every pose.
 */
export function readHumanAbdominalSection(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  rest: IAutoMovieResolvedBone,
  hip: IAutoMovieResolvedBone,
  heights: readonly number[],
) {
  const rotation = AutoMovieGeometryQuaternion.multiply(hip.worldRotation, AutoMovieGeometryQuaternion.inverse(rest.worldRotation));
  const local = AutoMovieGeometryRigidTransform.prepareLocalPoint({ position: hip.worldPosition, rotation });
  const right = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
  const cut = prepareHumanSkinContours({ positions, indices })(hip.worldPosition, right);
  const rows = heights.map((height): IRow => ({ height, front: null, back: null }));
  for (const { points, chords, faces } of cut) {
    const section = points.map(local);
    chords.forEach(([a, b], i) => {
      const p = section[a]!;
      const q = section[b]!;
      const low = Math.min(p.y, q.y);
      const high = Math.max(p.y, q.y);
      const face = faces[i]!;
      for (const row of rows) {
        if (row.height < low || row.height > high) continue;
        // A horizontal shelf contributes both ends, even when the level
        // crosses the skin more than once after the thigh has folded.
        if (low === high) {
          include(row, face, p.x);
          include(row, face, q.x);
        } else include(row, face, p.x + (q.x - p.x) * ((row.height - p.y) / (q.y - p.y)));
      }
    });
  }
  function point(v: number): IAutoMovieVector3 {
    return local({ x: positions[3 * v]!, y: positions[3 * v + 1]!, z: positions[3 * v + 2]! });
  }
  return { rows, point };
}

interface IRow {
  height: number;
  front: { face: number; x: number } | null;
  back: { face: number; x: number } | null;
}

function include(row: IRow, face: number, x: number): void {
  if (!row.front || row.front.x < x) row.front = { face, x };
  if (!row.back || row.back.x > x) row.back = { face, x };
}
