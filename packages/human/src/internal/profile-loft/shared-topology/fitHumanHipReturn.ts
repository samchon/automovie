import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import { fitHumanJoin } from "./fitHumanJoin";
import { mixPoint } from "./mixPoint";
import type { IHumanJoinWidths } from "./IHumanJoinWidths";

/**
 * The outer return keeps the first exposed gluteal section. Inside the
 * fork both thighs leave the common floor horizontally. Blend the two
 * sets of handles over the physical width between the groin and hip
 * rounds. Neither the floor nor the thigh tape moves in this fit.
 */
export function fitHumanHipReturn(
  builder: HumanQuadManifoldBuilder, start: number, at: (r: number) => number,
  before: AutoMovieVector3Tuple | undefined, widths: IHumanJoinWidths, suffix: string,
): void {
  const p = builder.getPosition(start);
  const thigh = builder.getPosition(at(6));
  const distance = Math.abs(p[0]);
  const span = widths.hip - widths.groin;
  const t = !before || distance <= widths.groin ? 0
    : span <= 0 ? 1 : Math.min(1, (distance - widths.groin) / span);
  const outer = t * t * (3 - 2 * t);
  const exposed = builder.getPosition(at(2));
  const first = builder.getPosition(at(3));
  const last = builder.getPosition(at(5));
  if (outer === 1 && before) {
    fitHumanJoin(builder, before, start, [at(0), at(1)], at(2), first, `hip${suffix}`);
    // Preserve the measured return between the exposure and the tape.
    builder.addJoinMeridian(`hip.thigh${suffix}`, [
      exposed, mixPoint(exposed, first, 4 / 3), mixPoint(thigh, last, 4 / 3), thigh,
    ], [at(2), at(3), at(4), at(5), at(6)]);
    return;
  }
  // The median path has no leg drawing at its origin. Evaluate its
  // quadratic three sevenths of the way to the first complete tape.
  // Pelvic meridians already have an exposed endpoint on the leg.
  const u = 3 / 7;
  const mid: AutoMovieVector3Tuple = before ? exposed : [
    p[0] + u * (thigh[0] - p[0]),
    p[1] + u * u * (thigh[1] - p[1]),
    p[2] + u * u * (thigh[2] - p[2]),
  ];
  const dx = (mid[0] - p[0]) / 3;
  const saddleA: AutoMovieVector3Tuple = [p[0] + dx, p[1], p[2]];
  const saddleB: AutoMovieVector3Tuple = [mid[0] - dx, (2 * p[1] + mid[1]) / 3, (2 * p[2] + mid[2]) / 3];
  const length = AutoMovieGeometrySolidVector.distance(p, mid) / 3;
  const entering = before && AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(p, before));
  const leaving = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(first, mid));
  const a = entering ? mixPoint(saddleA, AutoMovieGeometrySolidVector.add(p, AutoMovieGeometrySolidVector.scale(entering, length)), outer) : saddleA;
  const b = leaving ? mixPoint(saddleB, AutoMovieGeometrySolidVector.sub(mid, AutoMovieGeometrySolidVector.scale(leaving, length)), outer) : saddleB;
  builder.setPosition(at(2), mid);
  for (let i = 1; i < 3; ++i) {
    const v = i / 3;
    const s = 1 - v;
    builder.setPosition(at(i - 1), AutoMovieGeometrySolidVector.combine([
      [s * s * s, p], [3 * s * s * v, a], [3 * s * v * v, b], [v * v * v, mid],
    ]));
  }
  builder.addJoinMeridian(`hip${suffix}`, [p, a, b, mid], [start, at(0), at(1), at(2)]);
  fitHumanJoin(builder, b, at(2), [at(3), at(4), at(5)], at(6),
    builder.getPosition(at(7)), `hip.thigh${suffix}`);
}
