import type { IAutoMovieMesh, IAutoMovieModelDrawing, IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64, cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { add, addScaled, cross, dot, length, normalize, scale } from "../vectors/vector3";
import { drawingBudget } from "./drawingBudget";
import { drawingRings } from "./drawingRings";
import { roundSegments } from "./roundSegments";

/** Carry one circular section through tangent arcs or cut it on the turn bisectors. */
export function tubeDrawing({
  start, runs, radius, setback = 0,
}: IAutoMovieModelDrawing.ITube): IAutoMovieMesh {
  if (!runs.length || radius <= 0 || setback < 0)
    throw new RangeError("A tube needs runs, a positive radius and a nonnegative setback.");
  drawingBudget(runs.length);
  for (const run of runs) {
    // A unit vector can lose a few ulps when its components and norm are rounded.
    if (run.length <= 0 || Math.abs(length(run.toward) - 1) > 8 * Number.EPSILON)
      throw new RangeError("Each tube run needs a positive length and a unit direction.");
  }

  const within: number = DRAWN_DEVIATION / 2;
  const count: number = roundSegments(radius, 360, { within });
  drawingBudget(2 * count);
  const circle = Array.from({ length: count }, (_, i) => {
    const angle: number = i / count * (2 * Math.PI);
    return { x: radius * cosBinary64(angle), y: radius * sinBinary64(angle) };
  });
  const rings = drawingRings(count);
  let corner: IAutoMovieVector3 = start;
  const first: IAutoMovieVector3 = runs[0]!.toward;
  // Align a diameter with the first bend so both its inner and outer extrema are sampled.
  let normal: IAutoMovieVector3 = initialNormal(first, runs);
  let trimmed: number = 0;
  let priorCut: IAutoMovieVector3 | undefined;
  section(start, first, normal);

  for (let i = 0; i < runs.length; ++i) {
    const { toward, length: span } = runs[i]!;
    corner = addScaled(corner, toward, span);
    const next = runs[i + 1]?.toward;
    const axis = next && cross(toward, next);
    const sine: number = axis ? length(axis) : 0;
    if (!next || !axis || !sine) {
      if (next && dot(toward, next) < 0)
        throw new RangeError("Consecutive tube runs cannot reverse.");
      if (straight(span, 0) && !next) section(corner, toward, normal);
      continue;
    }
    const binormal = normalize(axis);
    const inward = cross(binormal, toward);
    const cosine: number = dot(toward, next);
    const halfTangent: number = cosine >= 0 ? sine / (1 + cosine) : (1 - cosine) / sine;
    const u: number = dot(normal, inward);
    const v: number = dot(normal, binormal);
    const outgoing = cross(binormal, next);
    const after = addScaled(scale(outgoing, u), binormal, v);
    if (setback === 0) {
      const cut = scale(inward, -halfTangent);
      straight(span, 0, cut);
      section(corner, toward, normal, cut);
      priorCut = scale(outgoing, halfTangent);
    } else {
      const bend: number = setback / halfTangent;
      if (bend <= radius)
        throw new RangeError("The tube radius must be smaller than the bend radius.");
      const entry = addScaled(corner, toward, -setback);
      if (straight(span, setback)) section(entry, toward, normal);
      const turn: number = atan2Binary64(sine, cosine);
      const steps: number = roundSegments(bend + radius, turn * (180 / Math.PI), { within });
      drawingBudget(steps * count);
      for (let step = 1; step < steps; ++step) {
        const angle: number = step / steps * turn;
        const c: number = cosBinary64(angle);
        const s: number = sinBinary64(angle);
        const half: number = sinBinary64(angle / 2);
        const centre = addScaled(addScaled(entry, toward, bend * s), inward, bend * (2 * half * half));
        const tangent = addScaled(scale(toward, c), inward, s);
        const radial = addScaled(scale(inward, c), toward, -s);
        section(centre, tangent, addScaled(scale(radial, u), binormal, v));
      }
      section(addScaled(corner, next, setback), next, after);
    }
    normal = after;
  }
  return rings.close();

  function straight(span: number, trim: number, cut?: IAutoMovieVector3): boolean {
    if (trimmed + trim > span)
      throw new RangeError("Tube bend setbacks must fit in each run.");
    if (priorCut || cut) {
      // Opposing mitres must leave a positive straight span at every angle.
      const reach = priorCut && cut ? addScaled(priorCut, cut, -1) : (priorCut ?? cut)!;
      if (radius * length(reach) >= span)
        throw new RangeError("The tube's mitres intersect within a run.");
      priorCut = undefined;
    }
    const remaining: boolean = span > trimmed + trim;
    trimmed = trim;
    return remaining;
  }

  function section(
    centre: IAutoMovieVector3,
    tangent: IAutoMovieVector3,
    x: IAutoMovieVector3,
    cut?: IAutoMovieVector3,
  ): void {
    const y = cross(tangent, x);
    rings.add((i) => {
      const p = circle[i]!;
      const offset = addScaled(scale(x, p.x), y, p.y);
      const point = add(centre, offset);
      return cut ? addScaled(point, tangent, dot(offset, cut)) : point;
    });
  }
}

function initialNormal(
  first: IAutoMovieVector3,
  runs: readonly IAutoMovieModelDrawing.IRun[],
): IAutoMovieVector3 {
  for (let i = 1; i < runs.length; ++i) {
    const axis = cross(first, runs[i]!.toward);
    if (length(axis)) return cross(normalize(axis), first);
  }
  const seed = Math.abs(first.x) < Math.abs(first.y)
    ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  return normalize(cross(first, seed));
}
