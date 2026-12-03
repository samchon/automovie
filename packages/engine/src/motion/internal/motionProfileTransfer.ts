/*
 * Adapted from Ruckig commit 14c9814ff00e683daa3877028b422411d2264653,
 * include/ruckig/block.hpp and include/ruckig/calculator_target.hpp.
 *
 * MIT License
 *
 * Copyright (c) 2021 Lars Berscheid
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import type { AutoMovieEngineMotionProfile as Profile } from "../AutoMovieEngineMotionProfile";
import { buildTransferSolution } from "./buildTransferSolution";
import { durationTransferProfile } from "./durationTransferProfile";
import { extremalTransferProfiles } from "./extremalTransferProfiles";

interface ITransferInterval {
  left: buildTransferSolution.ITransferSolution;
  right: buildTransferSolution.ITransferSolution;
}

export namespace motionProfileTransfer {
  export interface ITransferBlock {
    fastest: buildTransferSolution.ITransferSolution;
    blocked: readonly ITransferInterval[];
  }

  /** Prepare a joint's minimum time and the open intervals it cannot sustain. */
  export function prepareTransferBlock(
    joint: Profile.ITransferJoint,
  ): motionProfileTransfer.ITransferBlock | undefined {
    const { from, to } = joint;
    const identical =
      from.value === to.value && from.rate === to.rate &&
      from.acceleration === to.acceleration;
    const zero = identical ? constantTransfer(joint, 0) : undefined;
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
    const other = (offset: number): buildTransferSolution.ITransferSolution =>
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

  /** Find the earliest common time at or above all minima and the requested time. */
  export function synchronizeTransferTime(
    blocks: readonly motionProfileTransfer.ITransferBlock[],
    least: number,
  ): number {
    let time = blocks.reduce(
      (latest, block) => Math.max(latest, block.fastest.end),
      least,
    );
    const intervals = blocks.flatMap((block) => block.blocked)
      .sort((a, b) => a.left.end - b.left.end);
    for (const { left, right } of intervals)
      if (left.end < time && time < right.end) time = right.end;
    return time;
  }

  /** Reuse a known extremal boundary or solve the selected longer interval. */
  export function transferAtDuration(
    joint: Profile.ITransferJoint,
    block: motionProfileTransfer.ITransferBlock,
    duration: number,
  ): buildTransferSolution.ITransferSolution | undefined {
    if (duration === block.fastest.end) return block.fastest;
    for (const { left, right } of block.blocked) {
      if (duration === left.end) return left;
      if (duration === right.end) return right;
    }
    const { from, to } = joint;
    if (from.acceleration === 0 && to.acceleration === 0 && from.rate === to.rate &&
        to.value - from.value === from.rate * duration)
      return constantTransfer(joint, duration);
    return durationTransferProfile(joint, duration);
  }
}

function interval(a: buildTransferSolution.ITransferSolution, b: buildTransferSolution.ITransferSolution): ITransferInterval {
  return a.end < b.end ? { left: a, right: b } : { left: b, right: a };
}

/** A zero-time identity or an unforced constant-velocity interval. */
function constantTransfer(
  joint: Profile.ITransferJoint,
  duration: number,
): buildTransferSolution.ITransferSolution | undefined {
  return buildTransferSolution(
    joint,
    [0, 0, 0, duration, 0, 0, 0],
    "UDDU",
    "NONE",
    0,
    joint.rate,
    -joint.rate,
    joint.acceleration,
    -joint.acceleration,
    duration,
  );
}
