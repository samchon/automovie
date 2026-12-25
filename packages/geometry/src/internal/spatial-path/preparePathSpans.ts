import type {
  IAutoMovieMotionSpatialPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import * as V from "../vectors/vector3";
import type { IPathSpan } from "./IPathSpan";

// three.js 7817146 src/extras/curves/CatmullRomCurve3.js:49-60,145-241.
// The common tangent is with respect to the centripetal knot, then scaled
// separately to the unit parameter of each adjacent span.
/**
 * Read the spans between the places of a path.
 *
 * A point that is stated twice in a row is one place and adds no way. It keeps the
 * tilt of its first copy for the span before it and that of its last copy for the
 * span behind it.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the centripetal curve
 * @returns `null` for fewer than two places, or tilts that are not one for each point.
 */
export function preparePathSpans(
  path: IAutoMovieMotionSpatialPath,
): IPathSpan[] | null {
  if (path.tilt && path.tilt.length !== path.points.length) return null;
  const places: IPlace[] = [];
  for (const [i, point] of path.points.entries()) {
    const tilt: number = path.tilt?.[i] ?? 0;
    const last: IPlace | undefined = places.at(-1);
    if (last && same(last.point, point)) last.leaving = tilt;
    else places.push({ point: { ...point }, coming: tilt, leaving: tilt });
  }
  while (
    path.closed && places.length > 1 &&
    same(places.at(-1)!.point, places[0]!.point)
  )
    places[0]!.coming = places.pop()!.coming;
  const points: IAutoMovieVector3[] = places.map(({ point }) => point);
  const n: number = points.length;
  if (n < 2) return null;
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
      tilt: places[i]!.leaving,
      endTilt: places[j]!.coming,
    };
  });
}

interface IPlace {
  readonly point: IAutoMovieVector3;
  coming: number;
  leaving: number;
}

function same(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}
