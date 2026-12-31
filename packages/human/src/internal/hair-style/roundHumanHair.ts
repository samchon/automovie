import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import type { IHumanHairBody } from "./IHumanHairBody";
import { holdHumanHair } from "./holdHumanHair";
import { stepHumanHair } from "./stepHumanHair";

/**
 * Round the bends of a hair that rests on the body.
 *
 * A lock is stiff over a few centimetres, so it lies over a shoulder in an arc
 * and never in a corner. Each step takes the mean direction of the hair around
 * it, keeps its length and stays outside the head and the body.
 *
 * @param path Points from the centre of the head, metres, changed in place.
 * @param from Index of the first point that may move, at least one.
 * @param step Length of a step, metres.
 * @param shell Skin of the head.
 * @param body Body under it.
 * @param margin Clearance from both, metres.
 * @param side Side of the body on which the hair goes down.
 */
export function roundHumanHair(
  path: Float64Array,
  from: number,
  step: number,
  shell: IHumanHairShell,
  body: IHumanHairBody,
  margin: number,
  side: number,
): void {
  const count: number = path.length / 3;
  const reach: number = Math.round(REACH / step);
  if (reach < 1) return;
  const clearance: Float64Array = new Float64Array(3);
  const ways: Float64Array = new Float64Array(3 * count);
  for (let pass: number = 0; pass < PASSES; ++pass) {
    for (let k: number = 1; k < count; ++k)
      for (let axis: number = 0; axis < 3; ++axis)
        ways[3 * k +
        axis] = path[3 * k +
        axis]! - path[3 * k - 3 +
        axis]!;
    for (let k: number = from; k < count; ++k) {
      const at: number = 3 * k;
      // The last steps go on in the way of the hair before them.
      const near: number = Math.min(reach, k - 1);
      const next: number = Math.min(near, count - 1 - k);
      for (let axis: number = 0; axis < 3; ++axis) {
        let sum: number = 0;
        for (let other: number = k - near; other <= k + next; ++other)
          sum += (near + 1 - Math.abs(other - k)) * ways[3 * other + axis]!;
        path[at + axis] = path[at - 3 + axis]! + sum;
      }
      stepHumanHair(path, at, step);
      for (let turn: number = 0; turn < TURNS; ++turn) {
        const [x, y, z]: readonly number[] = [
          path[at]!,
          path[at + 1]!,
          path[at + 2]!,
        ];
        shell.clear(path, at, margin);
        const yBefore: number = path[at + 1]!;
        const met: boolean = body.clear(path, at, margin, side);
        // Outside of both nothing moves the step any more.
        if (!met && path[at] === x && path[at +
          1] === y && path[at +
          2] === z)
          break;
        // Hair that stays on top of the shoulder after some turns glides to its side;
        // once clearing the front or back wall, do not push it away from the body.
        if (met && path[at + 1]! > yBefore && turn >= TURNS / 2)
          path[at]! += 0.22 * step * side;
        stepHumanHair(path, at, step);
      }
      holdHumanHair(path, at, step, shell, body, margin, side, clearance);
    }
  }
}

/** Length to each side over which a lock is stiff, metres. */
const REACH: number = 0.025;

/** Times that the bends are rounded, since the body bends the hair again. */
const PASSES: number = 3;

/** Times that a step is put outside the body and back to its length. */
const TURNS: number = 6;
