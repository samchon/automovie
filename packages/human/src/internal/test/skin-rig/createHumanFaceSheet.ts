import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IHumanFaceRegion } from "../../face-motion/IHumanFaceRegion";
import type { IHumanFaceStations } from "../../face-motion/IHumanFaceStations";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { createHumanSkinTubeFace } from "./createHumanSkinTubeFace";

/**
 * Build the front of a head as one curved sheet of points, two millimetres apart, about the stations
 * of {@link createHumanSkinTubeFace}. Two rims meet at the height of the stomion between the corners
 * of the mouth. The points of the left half follow those of the right in the same order.
 *
 * @param scale Size of the head.
 * @returns The skin, the stations, an accuracy in proportion and a finder of the point nearest to a place in millimetres before
 *   the scale, on one lip if it is given.
 */
export function createHumanFaceSheet(scale: number = 1): {
  region: IHumanFaceRegion;
  positions: Float64Array;
  stations: IHumanFaceStations;
  accuracy: number;
  find: (y: number, z: number, lip?: 1 | -1) => number;
} {
  const stations: IHumanFaceStations = createHumanSkinTubeFace(scale).faceLandmarks;
  const points: number[] = [];
  const lips: number[] = [];
  for (const side of [1, -1])
    for (let out: number = side === 1 ? 0 : 2; out <= 70; out += 2)
      for (let y: number = 1440; y <= 1660; y += 2) {
        const beside: boolean = out <= 25 && y >= 1488 && y <= 1528;
        const own: number[] = beside ? (y === 1508 ? [1, -1] : [y > 1508 ? 1 : -1]) : [0];
        for (const lip of own) {
          points.push(100 - out * out / 60, y, side * out);
          lips.push(lip);
        }
      }
  const count: number = lips.length;
  return {
    region: {
      vertices: Int32Array.from({ length: count }, (_: unknown, v: number): number => v),
      head: new Float64Array(count).fill(1),
      lips: Int8Array.from(lips),
      lining: [],
      lipSides: Int8Array.from(lips),
    },
    positions: Float64Array.from(points, (p: number): number => p * scale / 1000),
    stations,
    accuracy: scale * HUMAN_SKIN_ACCURACY,
    find: (y: number, z: number, lip?: 1 | -1): number => {
      let nearest: number = Infinity;
      let found: number = -1;
      for (let v: number = 0; v < count; ++v) {
        if (lip !== undefined && lips[v] !== lip) continue;
        const far: number = AutoMovieGeometryMath.hypot(points[3 * v + 1]! - y, points[3 * v + 2]! - z);
        if (far >= nearest) continue;
        nearest = far;
        found = v;
      }
      return found;
    },
  };
}
