import type {
  IAutoMovieMotionSpatialPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import * as V from "../vectors/vector3";
import type { IPathSpan } from "./IPathSpan";

// three.js 7817146 src/extras/curves/CatmullRomCurve3.js:49-60,145-241.
// The common tangent is with respect to the centripetal knot, then scaled
// separately to the unit parameter of each adjacent span.
export function preparePathSpans(
  path: IAutoMovieMotionSpatialPath,
): IPathSpan[] | null {
  const points: IAutoMovieVector3[] = path.points.map((p) => ({ ...p }));
  const n: number = points.length;
  if (n < 2 || (path.tilt && path.tilt.length !== n)) return null;
  const count: number = path.closed ? n : n - 1;
  const chords: IAutoMovieVector3[] = [];
  const steps: number[] = [];
  for (let i: number = 0; i < count; i++) {
    const chord: IAutoMovieVector3 = V.subtract(
      points[(i + 1) % n]!,
      points[i]!,
    );
    const step: number = Math.sqrt(V.length(chord));
    // Own chord length can overflow binary64 on extreme point spacing.
    if (step <= 0 || step === Infinity) return null;
    steps.push(step);
    chords.push(chord);
  }
  const derivatives: IAutoMovieVector3[] = [];
  if (path.join !== "straight")
    for (let i: number = 0; i < n; i++) {
      const before: number = !path.closed && i === 0
        ? 0
        : (i + count - 1) % count;
      const after: number = !path.closed && i === count ? count - 1 : i;
      const h: number = steps[before]!;
      const k: number = steps[after]!;
      const d: IAutoMovieVector3 = V.add(
        V.scale(chords[before]!, k / (h + k) / h),
        V.scale(chords[after]!, h / (h + k) / k),
      );
      if (V.length(d) <= 0) return null;
      derivatives.push(d);
    }
  return chords.map((chord, i) => {
    const j: number = (i + 1) % n;
    const a: IAutoMovieVector3 = path.join === "straight"
      ? chord
      : V.scale(derivatives[i]!, steps[i]!);
    const b: IAutoMovieVector3 = path.join === "straight"
      ? chord
      : V.scale(derivatives[j]!, steps[i]!);
    const da: IAutoMovieVector3 = V.subtract(chord, a);
    const db: IAutoMovieVector3 = V.subtract(b, chord);
    return {
      a: points[i]!,
      b: points[j]!,
      linear: a,
      quadratic: V.subtract(V.scale(da, 2), db),
      cubic: V.subtract(db, da),
      tilt: path.tilt?.[i] ?? 0,
      endTilt: path.tilt?.[j] ?? 0,
    };
  });
}
