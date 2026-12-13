import {
  AutoMovieEngineEnvelope,
  AutoMovieEngineMath,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmAxis,
  IAutoMovieHumanArmBones,
} from "@automovie/interface";

import { normalizeHumanDirection as unit } from "../../kinematics/direction/normalizeHumanDirection";

/**
 * The walk for a side's bones.
 *
 * @param bones The bones, left frame.
 * @param soft Half the turn's length, mm.
 */
export function humanArmAxisWalk(
  bones: IAutoMovieHumanArmBones.IBones,
  soft: number,
): IAutoMovieHumanArmAxis.IAxis {
  const u: AutoMovieVector3Tuple = bones.upper;
  const l: AutoMovieVector3Tuple = bones.lower;
  const smooth = AutoMovieEngineEnvelope.prepareSmooth();

  // The heading turns from the humerus' direction onto the forearm's by a
  // smoothstep share over 2 soft, centred at `middle`.
  function blend(s: number, middle: number): AutoMovieVector3Tuple {
    const w: number = smooth((s - middle + soft) / (2 * soft));
    return unit([
      u[0] + w * (l[0] - u[0]),
      u[1] + w * (l[1] - u[1]),
      u[2] + w * (l[2] - u[2]),
    ]);
  }

  // The turn's samples for a middle, from its start on the humerus to its
  // end on the forearm, integrating the heading by Simpson's rule over each
  // step: the walk's position is the integral of its heading.
  const count: number = Math.max(8, Math.ceil((2 * soft) / STEP));
  function sampled(middle: number): AutoMovieVector3Tuple[] {
    const start: number = middle - soft;
    const out: AutoMovieVector3Tuple[] = [
      AutoMovieEngineSolidVector.add(
        bones.shoulder,
        AutoMovieEngineSolidVector.scale(u, start),
      ),
    ];
    const h: number = (2 * soft) / count;

    for (let i: number = 1; i <= count; i++) {
      const a: AutoMovieVector3Tuple = blend(start + (i - 1) * h, middle);
      const m: AutoMovieVector3Tuple = blend(start + (i - 0.5) * h, middle);
      const b: AutoMovieVector3Tuple = blend(start + i * h, middle);
      const d: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
        AutoMovieEngineSolidVector.add(
          AutoMovieEngineSolidVector.add(
            a,
            AutoMovieEngineSolidVector.scale(m, 4),
          ),
          b,
        ),
        h / 6,
      );
      out.push(AutoMovieEngineSolidVector.add(out[i - 1]!, d));
    }

    return out;
  }

  // Place the middle so the forearm's run meets the humerus' line at the
  // elbow centre: the corner's distance along the humerus moves one for one
  // with the middle, so a few passes close the miss.
  let middle: number = bones.humerus;
  let points: AutoMovieVector3Tuple[] = sampled(middle);
  for (let pass: number = 0; pass < PASSES; pass++) {
    const corner: number = cornerAlong(bones.shoulder, u, points[count]!, l);
    middle += bones.humerus - corner;
    points = sampled(middle);
  }

  const end: AutoMovieVector3Tuple = points[count]!;
  const start: number = middle - soft;
  const finish: number = middle + soft;
  const h: number = (2 * soft) / count;
  const tangents: readonly AutoMovieVector3Tuple[] = points.map(
    (_point, index): AutoMovieVector3Tuple =>
      AutoMovieEngineSolidVector.scale(blend(start + index * h, middle), h),
  );

  // The forearm's run past the turn: from the turn's end along the forearm,
  // measured from the elbow centre, which the corner has been placed on.
  const beyond: number = AutoMovieEngineSolidVector.dot(
    AutoMovieEngineSolidVector.sub(end, bones.elbow),
    l,
  );
  function heading(s: number): AutoMovieVector3Tuple {
    return s <= start ? u : s >= finish ? l : blend(s, middle);
  }
  function at(s: number): AutoMovieVector3Tuple {
    if (s <= start) return AutoMovieEngineSolidVector.add(bones.shoulder, AutoMovieEngineSolidVector.scale(u, s));
    if (s >= finish) return AutoMovieEngineSolidVector.add(end, AutoMovieEngineSolidVector.scale(l, s - finish));

    // Inside the turn the axis is the cubic Hermite of its samples with the
    // heading as their derivative, so it is C1 with the straight runs.
    const x: number = (s - start) / h;
    const i: number = Math.min(count - 1, Math.floor(x));
    const t: number = x - i;
    const a: AutoMovieVector3Tuple = points[i]!;
    const b: AutoMovieVector3Tuple = points[i + 1]!;
    const ta: AutoMovieVector3Tuple = tangents[i]!;
    const tb: AutoMovieVector3Tuple = tangents[i + 1]!;
    const h00: number = 2 * AutoMovieEngineMath.pow(t, 3) - 3 * t ** 2 + 1;
    const h10: number = AutoMovieEngineMath.pow(t, 3) - 2 * t ** 2 + t;
    const h01: number = -2 * AutoMovieEngineMath.pow(t, 3) + 3 * t ** 2;
    const h11: number = AutoMovieEngineMath.pow(t, 3) - t ** 2;

    return [0, 1, 2].map(
      (k: number): number =>
        h00 * a[k]! + h10 * ta[k]! + h01 * b[k]! + h11 * tb[k]!,
    ) as AutoMovieVector3Tuple;
  }

  return {
    at,
    heading,
    elbow: middle,
    fore: (d: number): number =>
      d >= beyond
        ? finish + (d - beyond)
        : middle + ((finish - middle) * Math.max(0, d)) / beyond,
    upper: (d: number): number =>
      d <= start
        ? d
        : start +
          ((middle - start) * (Math.min(bones.humerus, d) - start)) /
            (bones.humerus - start),
    soft,
  };
}

/**
 * Spacing of the turn's samples, mm.
 */
const STEP: number = 0.25;

/**
 * Passes placing the turn's middle; each leaves a fraction of the last miss.
 */
const PASSES: number = 4;

/**
 * Where, along the humerus' line from the shoulder centre, it passes closest to
 * the forearm's line through a point.
 */
function cornerAlong(
  origin: AutoMovieVector3Tuple,
  u: AutoMovieVector3Tuple,
  point: AutoMovieVector3Tuple,
  l: AutoMovieVector3Tuple,
): number {
  const w: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    origin,
    point,
  );
  const p: number = AutoMovieEngineSolidVector.dot(u, l);
  const q: number = AutoMovieEngineSolidVector.dot(u, w);
  const r: number = AutoMovieEngineSolidVector.dot(l, w);
  return (p * r - q) / (1 - p * p);
}
