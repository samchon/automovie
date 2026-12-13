import { AutoMovieEngineMath, AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootGuide,
  IAutoMovieHumanFootWebLine,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanFootFanPlane } from "../foot-fan/humanFootFanPlane";

/** A guide's point in the plane at a station. */
export function humanFootGuideAt(
  g: IAutoMovieHumanFootGuide.IGuide,
  line: IAutoMovieHumanFootWebLine.IWebLine,
  station: number,
): AutoMovieVector3Tuple {
  const t: readonly number[] = g.stations;
  const n: number = t.length;
  let q: [number, number];
  if (station <= t[0]!) q = tangent(g, 0, station);
  else if (station >= t[n - 1]!) q = tangent(g, n - 1, station);
  else {
    let lo: number = 0;
    let hi: number = n - 1;
    while (hi - lo > 1) {
      const m: number = (lo + hi) >> 1;
      if (t[m]! <= station) lo = m;
      else hi = m;
    }

    // The natural spline's cubic on this interval, from its end values and
    // second derivatives.
    const h: number = t[hi]! - t[lo]!;
    const a: number = (t[hi]! - station) / h;
    const b: number = 1 - a;
    q = [0, 1].map(
      (c: number): number =>
        a * g.values[lo]![c]! +
        b * g.values[hi]![c]! +
        (((AutoMovieEngineMath.pow(a, 3) - a) * g.curvatures[lo]![c]! +
          (AutoMovieEngineMath.pow(b, 3) - b) * g.curvatures[hi]![c]!) *
          h *
          h) /
          6,
    ) as [number, number];
  }
  const f: IAutoMovieLoftSectionFrame = humanFootFanPlane(line, station);

  return AutoMovieEngineSolidVector.add(
    f.origin,
    AutoMovieEngineSolidVector.add(
      AutoMovieEngineSolidVector.scale(f.v, q[0]),
      AutoMovieEngineSolidVector.scale(f.u, q[1]),
    ),
  );
}

/**
 * A guide beyond its first or last knot: the end's tangent line.
 */
function tangent(
  g: IAutoMovieHumanFootGuide.IGuide,
  i: number,
  station: number,
): [number, number] {
  const d: number = station - g.stations[i]!;

  return [0, 1].map(
    (c: number): number => g.values[i]![c]! + d * g.slopes[i]![c]!,
  ) as [number, number];
}
