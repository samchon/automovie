import {
  AutoMovieGeometrySolidVector,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanToothPlacement,
  IAutoMovieHumanTusk,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { prepareHumanTusk } from "./prepareHumanTusk";

/**
 * Carry the existing cervical outline along the selected centre line.
 * The buried end uses the same gingival depth as an ordinary crown.
 */
export function sketchHumanTusk(
  tooth: IAutoMovieHumanToothPlacement,
  tusk: IAutoMovieHumanTusk,
  accuracy: number,
  notes: IAutoMovieConstructionDiagnostic[],
): Pick<AutoMovieGeometryLoftAssembly.IMesh, "positions" | "indices"> | undefined {
  const arc = prepareHumanTusk(tooth, tusk, accuracy, notes);
  if (!arc) return undefined;
  const { recession = 0 } = tooth.crown;
  const row = (share: number): AutoMovieVector3Tuple[] => {
    const { centre, across, out, scale } = arc.section(share);
    return arc.root.map(([x, y]) =>
      AutoMovieGeometrySolidVector.combine([
        [1, centre],
        [x * scale, across],
        [y * scale, out],
      ]),
    );
  };
  const start = AutoMovieGeometrySolidVector.sub(
    tooth.neck,
    AutoMovieGeometrySolidVector.scale(tooth.axis, recession + HUMAN_MOUTH_PRIOR_GINGIVA / 2),
  );
  // Every sketch has the same winding and named meridians. Join those
  // directly so the narrow tip remains a single vertex at its exact station.
  const size: number = arc.root.length;
  const last: number = 1 + arc.intervals * size;
  const positions = new Float64Array(3 * (last + 1));
  const indices = new Uint32Array(6 * arc.intervals * size);
  positions.set(start);
  positions.set(arc.section(1).centre, 3 * last);
  let cursor: number = 0;
  for (let i: number = 0; i < arc.intervals; ++i) {
    const ring = row(i / arc.intervals);
    const base: number = 1 + i * size;
    for (let j: number = 0; j < size; ++j) {
      const a: number = base + j;
      const b: number = base + (j + 1) % size;
      positions.set(ring[j]!, 3 * a);
      // Across cross outward points opposite the direction of growth.
      if (i === 0) {
        indices[cursor++] = 0;
        indices[cursor++] = a;
        indices[cursor++] = b;
      } else {
        indices[cursor++] = a - size;
        indices[cursor++] = a;
        indices[cursor++] = b - size;
        indices[cursor++] = b - size;
        indices[cursor++] = a;
        indices[cursor++] = b;
      }
      if (i === arc.intervals - 1) {
        indices[cursor++] = a;
        indices[cursor++] = last;
        indices[cursor++] = b;
      }
    }
  }
  return { positions, indices };
}
