import { createConstantMotionTransfer } from "./createConstantMotionTransfer";
import { extremalTransferProfiles } from "./extremalTransferProfiles";
import type { IMotionProfileTransferBlock } from "./IMotionProfileTransferBlock";
import type { IMotionProfileTransferInterval } from "./IMotionProfileTransferInterval";
import type { IMotionTransferSolution } from "./IMotionTransferSolution";
import type { AutoMovieEngineMotionProfile as Profile } from "../../../motion/AutoMovieEngineMotionProfile";

/** Prepare a joint's minimum time and the open intervals it cannot sustain. */
export function prepareMotionTransferBlock(
  joint: Profile.ITransferJoint,
): IMotionProfileTransferBlock | undefined {
  const { from, to } = joint;
  const identical =
    from.value === to.value && from.rate === to.rate &&
    from.acceleration === to.acceleration;
  const zero = identical ? createConstantMotionTransfer(joint, 0) : undefined;
  if (zero && from.rate === 0 && from.acceleration === 0)
    return { fastest: zero, blocked: [] };
  const profiles = extremalTransferProfiles(joint);
  if (zero && profiles.every((profile) => profile.end > 0))
    profiles.unshift(zero);

  if (profiles.length === 4) {
    // Opposite-direction algebra can give a duplicate at a degenerate boundary.
    const sameBoundary = (i: number, j: number, ulps: number): boolean => {
      const a = profiles[i];
      const b = profiles[j];
      return a.direction !== b.direction &&
        Math.abs(a.end - b.end) < ulps * Number.EPSILON;
    };
    if (sameBoundary(0, 1, 32)) profiles.splice(1, 1);
    else if (sameBoundary(2, 3, 256) || sameBoundary(0, 3, 256))
      profiles.splice(3, 1);
    else return undefined;
  }
  const count = profiles.length;
  if (count === 0 || count > 5) return undefined;
  const sorted = profiles.reduce(
    (min, profile, i) => profile.end < profiles[min].end ? i : min,
    0,
  );
  const fastest = profiles[sorted];
  const other = (offset: number): IMotionTransferSolution =>
    profiles[(sorted + offset) % count];
  if (count === 1 || (count === 2 &&
      Math.abs(fastest.end - other(1).end) < 8 * Number.EPSILON))
    return { fastest, blocked: [] };
  if (count === 2) return { fastest, blocked: [interval(fastest, other(1))] };
  if (count === 3) return { fastest, blocked: [interval(other(1), other(2))] };
  if (count === 5) {
    const [a, b, c, d] = [other(1), other(2), other(3), other(4)];
    return {
      fastest,
      blocked: a.direction === b.direction
        ? [interval(a, b), interval(c, d)]
        : [interval(a, d), interval(b, c)],
    };
  }
  return undefined;
}

function interval(a: IMotionTransferSolution, b: IMotionTransferSolution): IMotionProfileTransferInterval {
  return a.end < b.end ? { left: a, right: b } : { left: b, right: a };
}
