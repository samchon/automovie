import {
  AutoMovieGeometryBernsteinSubdivision64,
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigJointBall } from "@automovie/interface";

import { encloseBorder } from "../motion-measuring/encloseBorder";
import { monomialControls } from "../motion-measuring/monomialControls";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { readCells } from "./readCells";
import { restartCubic } from "./restartCubic";

/**
 * Find excursions past a measured border, including between pictures.
 *
 * Both swings stay inside the disk around their control box. Discard a disk
 * entirely inside the border. Where the whole disk is outside, seek only
 * a greater miss. Else bracket each crossing to the time tolerance.
 * A bound alone never supplies a miss or its weight.
 */
export function borderFaults(
  ball: IAutoMovieRigJointBall,
  { curves, start, seconds }: IJointStretch,
  allowance: number,
  shortest: number,
): readonly IFault[] {
  const x: Float64Array = curves[0]!;
  const y: Float64Array = curves[1]!;
  const read = (at: number): ISwing => {
    const { angle, most } = AutoMovieGeometryRigRoomOperations.borderAround(
      ball,
      AutoMovieGeometryCubicPieceOperations.cubicValue(x, 0, at),
      AutoMovieGeometryCubicPieceOperations.cubicValue(y, 0, at),
      0,
    )!;
    return { at, excess: angle.most - most.least, limit: most.least };
  };
  const faults: IFault[] = [];
  const add = (from: number, to: number, peak: ISwing): void => {
    if (peak.excess <= allowance) return;
    const found = {
      interval: { start: start + from, end: start + to },
      worst: start + peak.at,
      weight: peak.excess / allowance,
    };
    faults.push({
      ...found,
      remains: { value: peak.excess / peak.limit, unit: "share" },
      cells: readCells(found, (second) =>
        Math.max(0, read(Math.max(from, Math.min(to, second - start))).excess) / allowance),
    });
  };
  function visit(
    left: ISwing,
    right: ISwing,
    a: readonly number[],
    b: readonly number[],
    best?: ISwing,
  ): ISwing {
    const { angle, most } = encloseBorder(ball, a, b);
    let peak: ISwing = left.excess >= right.excess ? left : right;
    if (best && best.excess >= peak.excess) peak = best;
    const upper: number = angle.most - most.least;
    if (
      upper <= (best?.excess ??
      allowance) &&
      peak.excess <= (best?.excess ??
      allowance)
    )
      return peak;
    const center: number = (left.at + right.at) / 2;
    const outside: boolean = best !== undefined ||
      angle.least - most.most > allowance;
    if (
      center > left.at &&
      center < right.at &&
      (!outside ||
      upper > peak.excess)
    ) {
      const middle: ISwing = read(center);
      if (middle.excess > peak.excess) peak = middle;
      if (right.at - left.at > shortest) {
        const [ax, bx] = AutoMovieGeometryBernsteinSubdivision64.splitS(a, 0.5);
        const [ay, by] = AutoMovieGeometryBernsteinSubdivision64.splitS(b, 0.5);
        const first: ISwing = visit(
          left,
          middle,
          ax,
          ay,
          outside ? peak : undefined,
        );
        if (first.excess > peak.excess) peak = first;
        const last: ISwing = visit(
          middle,
          right,
          bx,
          by,
          outside ? peak : undefined,
        );
        if (last.excess > peak.excess) peak = last;
        if (!outside) return peak;
      }
    }
    if (!best) add(left.at, right.at, peak);
    return peak;
  }
  // Even in a stretch shorter than the time tolerance, visit each turn.
  const ends: number[] = [
    ...AutoMovieGeometryCubicPieceOperations.cubicTurns(x, 0, 0, seconds),
    ...AutoMovieGeometryCubicPieceOperations.cubicTurns(y, 0, 0, seconds),
    seconds,
  ];
  let left: ISwing = read(0);
  if (seconds === 0) add(0, 0, left);
  for (const end of ends.sort((a, b) => a - b)) {
    if (end <= left.at) continue;
    const right: ISwing = read(end);
    const controls = (curve: Float64Array): readonly number[] =>
      monomialControls(
        left.at === 0 ? curve : restartCubic(curve, left.at),
        end - left.at,
      );
    visit(left, right, controls(x), controls(y));
    left = right;
  }
  return faults;
}

interface ISwing {
  readonly at: number;
  readonly excess: number;
  readonly limit: number;
}
