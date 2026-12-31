import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { DIGIT_EXIT } from "./DIGIT_EXIT";
import { findRowByPlace } from "./findRowByPlace";
import { mixPoint } from "./mixPoint";
import { resolveSketchPlaces } from "./resolveSketchPlaces";

/** Orient a section by its area vector, independently of the hand or foot pose. */
export function readDigitSection(sketch: IHumanSkinSketch, mirror: boolean, place: number = DIGIT_EXIT) {
  const at: number = findRowByPlace(resolveSketchPlaces(sketch), place);
  const i: number = Math.floor(at);
  const source = sketch.rows[i]!;
  const next = i === at ? undefined : sketch.rows[i + 1]!;
  const row: readonly AutoMovieVector3Tuple[] = !mirror && i === at ? source :
    source.map((p, j): AutoMovieVector3Tuple => {
      const q = i === at ? p : mixPoint(p, next![j]!, at - i);
      return mirror ? [-q[0], q[1], q[2]] : q;
    });
  // Accumulate the section centre and its oriented fan in one walk.
  // The first corner is the common origin of every triangle.
  const origin: AutoMovieVector3Tuple = row[0]!;
  const sum: AutoMovieVector3Tuple = [origin[0], origin[1], origin[2]];
  const area: AutoMovieVector3Tuple = [0, 0, 0];
  let x: number = 0, y: number = 0, z: number = 0;
  for (let j: number = 1; j < row.length; ++j) {
    const p: AutoMovieVector3Tuple = row[j]!;
    sum[0] += p[0];
    sum[1] += p[1];
    sum[2] += p[2];
    const dx: number = p[0] - origin[0], dy: number = p[1] - origin[1], dz: number = p[2] - origin[2];
    area[0] += y * dz - z * dy;
    area[1] += z * dx - x * dz;
    area[2] += x * dy - y * dx;
    x = dx;
    y = dy;
    z = dz;
  }
  return { row, center: AutoMovieGeometrySolidVector.scale(sum, 1 / row.length), axis: AutoMovieGeometrySolidVector.unit(area) };
}
