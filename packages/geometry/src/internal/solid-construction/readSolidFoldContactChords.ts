import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { IChordsSection } from "./IChordsSection";
import type { IReadSolidFoldContactChordsChordsWall } from "./IReadSolidFoldContactChordsChordsWall";
import type { ISolidFoldContactChords } from "./ISolidFoldContactChords";
import { READ_SOLID_FOLD_CONTACT_CHORDS_ROUNDING } from "./READ_SOLID_FOLD_CONTACT_CHORDS_ROUNDING";
import { READ_SOLID_FOLD_CONTACT_CHORDS_STEPS } from "./READ_SOLID_FOLD_CONTACT_CHORDS_STEPS";
import {
  acosBinary64,
  cosBinary64,
  sinBinary64,
  tanBinary64,
} from "../binary64/binary64Operations";

/**
 * Read the chords from a fold point to a rolling ball's two wall contacts.
 *
 * A ball rolling in a fold touches its two walls, read in the plane
 * square to the fold's curve with each wall as its circle of curvature across
 * the curve.
 *
 * In that plane the host's section leaves the curve point `X` along its kept
 * direction `e_h` and bends toward its outward normal `n_h` with the normal
 * curvature `k_h = II(e_h, e_h)`, and the part's likewise. A section taken as
 * its circle of curvature is `P(u) = X + e sin(k u) / k + n (1 - cos(k u)) / k`
 * at the arc length `u`, with the outward normal `N(u) = n cos(k u) - e sin(k
 * u)`; a ball of radius `R` that touches it there has its centre at `P(u) + R
 * N(u)`. The two walls' centres agree at the ball: two equations in the two arc
 * lengths, solved by Newton from the wedge's tangent length `R tan(beta / 2)`,
 * with `d/du (P + R N) = (1 - R k) T(u)`. The chord of each wall is the
 * straight distance from `X` to its contact. It is exact on walls whose
 * sections are circles or lines (a plane, a sphere, a cylinder cut square to
 * its axis), and leaves the walls' third-order terms elsewhere; the wedge's
 * tangent length is its limit as both curvatures vanish (Choi and Ju 1989 and
 * Chuang and Hwang 1997 define the same ball by the offsets' intersection, read
 * here in the section instead of marched).
 *
 * Returns null where the walls make no fold there or the solve does not
 * settle. With `diff`, the kept part wall faces into the part.
 */
export function readSolidFoldContactChords(
  part: IAutoMovieSolidSurface,
  face: IAutoMovieSolidSurface,
  diff: boolean,
  p: IAutoMovieSolidIntersection.IPoint,
  radius: number,
): IAutoMovieResult<ISolidFoldContactChords | null, IAutoMovieGeometryError, null> {
  const partSample = part.jet(p.s, p.phi);
  if (!partSample.success) return partSample;
  const hostSample = face.jet(p.y, p.theta);
  if (!hostSample.success) return hostSample;
  return { success: true, value: solve(partSample.value, hostSample.value) };

  function solve(
    a: IAutoMovieSolidSurface.IJet,
    b: IAutoMovieSolidSurface.IJet,
  ): ISolidFoldContactChords | null {
    const direction: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
      p.tangent,
    );
    const rawA: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
      AutoMovieGeometrySolidVector.cross(a.u, a.v),
    );
    const rawB: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
      AutoMovieGeometrySolidVector.cross(b.u, b.v),
    );
    if (direction === null || rawA === null || rawB === null) return null;
  // Bound after the refusal, so the hoisted readers below see a present
  // curve direction.
    const along: AutoMovieVector3Tuple = direction;

  // Both outward normals read in the plane square to the curve: a curve that lies on one wall and within a tolerance of the other is
  // tangent to the second only to that tolerance, and the section's two circles must lie in one plane to meet.
    function inPlane(
      n: AutoMovieVector3Tuple,
      sign: number,
    ): AutoMovieVector3Tuple | null {
      return AutoMovieGeometrySolidVector.unit(
        AutoMovieGeometrySolidVector.scale(
          AutoMovieGeometrySolidVector.sub(
            n,
            AutoMovieGeometrySolidVector.scale(
              along,
              AutoMovieGeometrySolidVector.dot(n, along),
            ),
          ),
          sign,
        ),
      );
    }
    const nA: AutoMovieVector3Tuple | null = inPlane(
      rawA,
      part.orientation * (diff ? -1 : 1),
    );
    const nB: AutoMovieVector3Tuple | null = inPlane(rawB, face.orientation);
    if (nA === null || nB === null) return null;

  /**
   * One wall in the section: its kept direction, toward the other wall's
   * outward normal, and its curvature toward its own.
   */
    function wall(
      j: IAutoMovieSolidSurface.IJet,
      own: AutoMovieVector3Tuple,
      other: AutoMovieVector3Tuple,
    ): IReadSolidFoldContactChordsChordsWall | null {
      const square: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
        AutoMovieGeometrySolidVector.cross(own, along),
      );
      if (square === null) return null;
      const facing: number = AutoMovieGeometrySolidVector.dot(square, other);
      if (Math.abs(facing) <= 1e-9) return null;
      const e: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
        square,
        facing > 0 ? 1 : -1,
      );
      const chart: [number, number] | null = AutoMovieGeometrySolidVector.solve2(
        AutoMovieGeometrySolidVector.dot(j.u, j.u),
        AutoMovieGeometrySolidVector.dot(j.u, j.v),
        AutoMovieGeometrySolidVector.dot(j.u, j.v),
        AutoMovieGeometrySolidVector.dot(j.v, j.v),
        [
          AutoMovieGeometrySolidVector.dot(e, j.u),
          AutoMovieGeometrySolidVector.dot(e, j.v),
        ],
      );
      if (chart === null) return null;
      const [x, y]: [number, number] = chart;
      return {
      e,
      n: own,
      k:
        x * x * AutoMovieGeometrySolidVector.dot(j.uu, own) +
        2 * x * y * AutoMovieGeometrySolidVector.dot(j.uv, own) +
        y * y * AutoMovieGeometrySolidVector.dot(j.vv, own),
    };
    }
    const host: IReadSolidFoldContactChordsChordsWall | null = wall(b, nB, nA);
    const mound: IReadSolidFoldContactChordsChordsWall | null = wall(a, nA, nB);
    if (host === null || mound === null) return null;

  /**
   * A wall's circle at an arc length: its point from the curve point, the
   * ball's centre from it and the centre's rate.
   */
    function section(
    w: { e: AutoMovieVector3Tuple; n: AutoMovieVector3Tuple; k: number },
    u: number,
  ): IChordsSection {
      const x: number = w.k * u;
      const small: boolean = Math.abs(x) < 1e-4;
      const sine: number = small ? u * (1 - (x * x) / 6) : sinBinary64(x) / w.k;
      const versine: number = small
        ? ((w.k * u * u) / 2) * (1 - (x * x) / 12)
        : (1 - cosBinary64(x)) / w.k;
      const point: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine(
        [
          [sine, w.e],
          [versine, w.n],
        ],
      );
      const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine(
        [
          [cosBinary64(x), w.n],
          [-sinBinary64(x), w.e],
        ],
      );
      const tangent: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine(
        [
          [cosBinary64(x), w.e],
          [sinBinary64(x), w.n],
        ],
      );
      return {
        point,
        centre: AutoMovieGeometrySolidVector.combine([
          [1, point],
          [radius, normal],
        ]),
        rate: AutoMovieGeometrySolidVector.scale(tangent, 1 - radius * w.k),
      };
    }

  // From the wedge's tangent length, bring the two centres together.
    const beta: number = acosBinary64(
      Math.max(-1, Math.min(1, AutoMovieGeometrySolidVector.dot(nA, nB))),
    );
    let uh: number = radius * tanBinary64(beta / 2);
    let up: number = uh;
    for (
      let step: number = 0;
      step < READ_SOLID_FOLD_CONTACT_CHORDS_STEPS;
      ++step
    ) {
      const h: { point: AutoMovieVector3Tuple; centre: AutoMovieVector3Tuple; rate: AutoMovieVector3Tuple } = section(
        host,
        uh,
      );
      const m: { point: AutoMovieVector3Tuple; centre: AutoMovieVector3Tuple; rate: AutoMovieVector3Tuple } = section(
        mound,
        up,
      );
      const gap: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
        h.centre,
        m.centre,
      );
      if (
        AutoMovieGeometrySolidVector.norm(gap) <=
        READ_SOLID_FOLD_CONTACT_CHORDS_ROUNDING * radius
      )
      return uh > 0 && up > 0
        ? { host: AutoMovieGeometrySolidVector.norm(h.point), part: AutoMovieGeometrySolidVector.norm(m.point) }
        : null;
      const move: [number, number] | null = AutoMovieGeometrySolidVector.solve2(
        AutoMovieGeometrySolidVector.dot(h.rate, h.rate),
        -AutoMovieGeometrySolidVector.dot(h.rate, m.rate),
        -AutoMovieGeometrySolidVector.dot(h.rate, m.rate),
        AutoMovieGeometrySolidVector.dot(m.rate, m.rate),
        [
          -AutoMovieGeometrySolidVector.dot(h.rate, gap),
          AutoMovieGeometrySolidVector.dot(m.rate, gap),
        ],
      );
      if (move === null) return null;
      uh += move[0];
      up += move[1];
    }

  // The steps ran out above the residual's bound: the contact stands where the last step left it only if that step no longer moved it.
    const h: { point: AutoMovieVector3Tuple; centre: AutoMovieVector3Tuple; rate: AutoMovieVector3Tuple } = section(
      host,
      uh,
    );
    const m: { point: AutoMovieVector3Tuple; centre: AutoMovieVector3Tuple; rate: AutoMovieVector3Tuple } = section(
      mound,
      up,
    );
    return uh > 0 && up > 0 && AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(h.centre, m.centre)) <= 1e-9 * radius
      ? {
          host: AutoMovieGeometrySolidVector.norm(h.point),
          part: AutoMovieGeometrySolidVector.norm(m.point),
        }
      : null;
  }
}
