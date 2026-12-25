import { AutoMovieGeometryMath, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";

const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FRONT: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * Neck base girth over the back neck point (`cervicale`), both lateral side-neck
 * points (`sideNeckPointHeight`) and the front neck point (`suprasternale`),
 * following ISO 8559-1 5.3.3.
 *
 * A single oblique plane through `cervicale` and `suprasternale` passes well below
 * `sideNeckPointHeight` on the sides and slices into the flared trapezius shoulders.
 * Splitting the saddle curve into a posterior half-plane (`neckBack` to side neck)
 * and an anterior half-plane (side neck to `neckFront`) bounded laterally by the
 * side-neck junction keeps the tape strictly on the neck base.
 */
export function readHumanNeckBaseGirth(input: {
  readonly cut: (point: IAutoMovieVector3, normal: IAutoMovieVector3) => IHumanSkinContour[];
  readonly neckBack: IAutoMovieVector3;
  readonly neckFront: IAutoMovieVector3;
  readonly sideNeckCenter: IAutoMovieVector3;
}): number {
  const { cut, neckBack, neckFront, sideNeckCenter } = input;
  const sideTape = findHumanSkinTape(
    cut(sideNeckCenter, UP),
    sideNeckCenter,
    { left: LEFT, front: FRONT, up: UP },
  );
  if (sideTape === null || sideTape.contour.points.length < 3) {
    throw new Error(`No neck skin at ${JSON.stringify(sideNeckCenter)}.`);
  }
  const sidePoints: readonly IAutoMovieVector3[] = sideTape.contour.points;
  const neckLeft: IAutoMovieVector3 = sidePoints.reduce((best, p) => (p.x > best.x ? p : best));
  const neckRight: IAutoMovieVector3 = sidePoints.reduce((best, p) => (p.x < best.x ? p : best));
  const sideMid: IAutoMovieVector3 = V.scale(V.add(neckLeft, neckRight), 0.5);
  const sideChord: IAutoMovieVector3 = V.subtract(neckLeft, neckRight);
  const sideHalf: number = Math.abs(neckLeft.x - neckRight.x) / 2;

  function halfArc(from: IAutoMovieVector3, to: IAutoMovieVector3): number {
    const delta: IAutoMovieVector3 = V.subtract(to, from);
    const reach: number = V.length(delta);
    if (reach <= 1e-6) {
      return V.length(V.subtract(neckLeft, from)) + V.length(V.subtract(neckRight, from));
    }
    const front: IAutoMovieVector3 = V.scale(delta, 1 / reach);
    const up: IAutoMovieVector3 = V.normalize(V.cross(front, LEFT));
    const skin: IAutoMovieVector3[] = cut(from, up)
      .flatMap(({ points }) => points)
      .filter((point) => {
        const along: number = V.dot(V.subtract(point, from), front);
        return Math.abs(point.x - sideMid.x) <= sideHalf + 1e-6 && along >= -1e-6 && along <= reach + 1e-6;
      });
    const tape = findHumanSkinTape(
      [{ points: [from, to, neckLeft, neckRight, ...skin], chords: [], faces: [] }],
      from,
      { left: LEFT, front, up },
    );
    if (tape === null) {
      return V.length(V.subtract(neckLeft, from)) + V.length(V.subtract(neckRight, from));
    }
    // The convex hull closes along the projected chord between `neckLeft` and `neckRight`.
    const projectedChord: number = AutoMovieGeometryMath.hypot(
      V.dot(sideChord, LEFT),
      V.dot(sideChord, front),
    );
    return tape.girth - projectedChord;
  }

  const backArc: number = halfArc(neckBack, sideMid);
  const frontArc: number = halfArc(sideMid, neckFront);
  return backArc + frontArc;
}
