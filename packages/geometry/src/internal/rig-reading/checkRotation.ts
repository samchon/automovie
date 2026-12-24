import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { IDENTITY } from "./IDENTITY";
import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";

/** Test whether a stated rotation has the norm 1. */
export function checkRotation(
  report: IReadingReport,
  segments: ReadingPath,
  { x, y, z, w }: IAutoMovieQuaternion,
): boolean {
  const norm: number = AutoMovieGeometryMath.hypot(x, y, z, w);
  if (Math.abs(norm - 1) <= UNIT_TOLERANCE) return true;
  addFinding(report, {
    kind: "range",
    segments,
    value: [x, y, z, w],
    expected: `A rotation of norm 1 within ${UNIT_TOLERANCE}`,
    reason: `${segments[segments.length - 1]} has the norm ${norm}.`,
    fix: "Divide the rotation by its norm.",
    remedy: {
      at: segments,
      to: norm > 0
        ? { x: x / norm, y: y / norm, z: z / norm, w: w / norm }
        : IDENTITY.rotation,
    },
  });
  return false;
}
