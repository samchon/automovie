import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_LEG_FORM } from "../limb/HUMAN_LEG_FORM";
import { HUMAN_TAPE_DIRECTIONS } from "../limb/HUMAN_TAPE_DIRECTIONS";
import { focusHumanRelief } from "./focusHumanRelief";

/**
 * Seat two ankle generators on the actual caliper contacts. Work in the
 * unreflected leg frame, before the leg turns into the foot. A contact on
 * the oblique plane need not be an extremum along the world's left axis.
 */
export function placeHumanAnkleRails(
  leg: IHumanSkinSketch, columns: Float64Array, row: number,
): { medial: number; lateral: number } | undefined {
  const frame = leg.profile?.frame?.(2);
  if (!frame || !Number.isInteger(row)) return undefined;
  const points = leg.rows[row]!;
  const section = points.map((point) => {
    const delta = AutoMovieGeometrySolidVector.sub(point, frame.origin);
    return { x: AutoMovieGeometrySolidVector.dot(delta, frame.side), z: AutoMovieGeometrySolidVector.dot(delta, frame.front) };
  });
  let least: number = Infinity;
  let medial: number = 0;
  let lateral: number = 0;
  // The same nine jaw directions as spanHumanAnkle. Keep the first
  // pair on a tie, including a broad flat beside one of the bones.
  for (const turn of [-22, -16, -11, -5, 0, 5, 11, 16, 22]) {
    const { cos, sin } = HUMAN_TAPE_DIRECTIONS[(turn + 360) % 360]!;
    let low: number = Infinity;
    let high: number = -Infinity;
    let inner: number = 0;
    let outer: number = 0;
    for (let k = 0; k < section.length; ++k) {
      const p = section[k]!;
      const projection: number = p.x * cos + p.z * sin;
      if (projection < low) {
        low = projection;
        outer = k;
      }
      if (projection > high) {
        high = projection;
        inner = k;
      }
    }
    if (high - low < least) {
      least = high - low;
      medial = inner;
      lateral = outer;
    }
  }
  if (least <= 0 || medial === lateral) return undefined;
  const count = points.length;
  const angle = (k: number): number => columns[k]! * 360 / count;
  const place = (column: number, width: number): number => {
    const bearing = column * 360 / count;
    const focus = focusHumanRelief({ place: 2, bearing, width }, columns.length, angle);
    let best: number = Infinity;
    let index: number = 0;
    for (let k = 0; k < columns.length; ++k) {
      const turn: number = focus(angle(k));
      columns[k] = turn * count / 360;
      const offset: number = Math.abs(AutoMovieGeometryMath.shortestDegrees(turn - bearing));
      if (offset < best) {
        best = offset;
        index = k;
      }
    }
    columns[index] = column;
    return index;
  };
  return {
    medial: place(medial, HUMAN_LEG_FORM.swellings.medialMalleolus!.width),
    lateral: place(lateral, HUMAN_LEG_FORM.swellings.lateralMalleolus!.width),
  };
}
