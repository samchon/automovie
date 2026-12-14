import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import type { ILane } from "./ILane";
import type { ILaneSpan } from "./ILaneSpan";
import { lerpMotionKeyValue } from "./lerpMotionKeyValue";

/**
 * Prepare one lane's segment: its exact Bernstein position and rate controls
 * and its binary64 readers.
 *
 * A stop segment is the minimum-jerk quintic; any other is the cubic Hermite
 * of its one-sided key tangents, read by de Casteljau.
 */
export function prepareLaneSpan(
  lane: ILane,
  i: number,
  h: IMotionKeyFraction,
  stop: boolean,
): ILaneSpan {
  const left: IMotionKeyFraction = lane.positions[i]!;
  const right: IMotionKeyFraction = lane.positions[i + 1]!;
  const from: number = lane.values[i]!;
  const to: number = lane.values[i + 1]!;
  const slope: IMotionKeyFraction = lane.slopes[i]!;
  if (stop) {
    const peak: number = roundMotionKeyFraction(
      scaleMotionKeyFraction(slope, 15n, 8n),
    );
    return {
      position: [left, left, left, right, right, right],
      rates: [
        MOTION_KEY_ZERO,
        MOTION_KEY_ZERO,
        scaleMotionKeyFraction(slope, 5n),
        MOTION_KEY_ZERO,
        MOTION_KEY_ZERO,
      ],
      at: (share: number): number => lerpMotionKeyValue(from, to, share),
      speed: (scale: number): number => peak * scale,
    };
  }
  const start: number = lane.outgoing[i]!;
  const end: number = lane.incoming[i + 1]!;
  const m0: IMotionKeyFraction = toMotionKeyFraction(start);
  const m1: IMotionKeyFraction = toMotionKeyFraction(end);
  const inner0: IMotionKeyFraction = addMotionKeyFractions(
    left,
    scaleMotionKeyFraction(multiplyMotionKeyFractions(h, m0), 1n, 3n),
  );
  const inner1: IMotionKeyFraction = subtractMotionKeyFractions(
    right,
    scaleMotionKeyFraction(multiplyMotionKeyFractions(h, m1), 1n, 3n),
  );
  const middle: IMotionKeyFraction = subtractMotionKeyFractions(
    scaleMotionKeyFraction(slope, 3n),
    addMotionKeyFractions(m0, m1),
  );
  const b: number = roundMotionKeyFraction(inner0);
  const c: number = roundMotionKeyFraction(inner1);
  const m: number = roundMotionKeyFraction(middle);
  return {
    position: [left, inner0, inner1, right],
    rates: [m0, middle, m1],
    at: (u: number): number => {
      const mid: number = lerpMotionKeyValue(b, c, u);
      return lerpMotionKeyValue(
        lerpMotionKeyValue(lerpMotionKeyValue(from, b, u), mid, u),
        lerpMotionKeyValue(mid, lerpMotionKeyValue(c, to, u), u),
        u,
      );
    },
    speed: (u: number): number =>
      lerpMotionKeyValue(
        lerpMotionKeyValue(start, m, u),
        lerpMotionKeyValue(m, end, u),
        u,
      ),
  };
}
