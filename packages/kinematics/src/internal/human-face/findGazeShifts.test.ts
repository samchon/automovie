import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILedGaze } from "../human-layers/ILedGaze";
import type { IFaceSource } from "./IFaceSource";
import type { IGazeShift } from "./IGazeShift";
import { findGazeShifts } from "./findGazeShifts";

/** Both eyes turned to the left by some degrees. */
function eyes(yaw: number): Pick<Reader.ISubject, "bones"> {
  const half: number = yaw * Q.DEG2RAD / 2;
  const worldRotation = { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
  const bones: IAutoMovieResolvedBone[] = [];
  for (const bone of ["leftEye", "rightEye"] as const) bones[Index[bone]] =
    { bone, worldRotation, localRotation: worldRotation, worldPosition: { x: 0, y: 1.6, z: 0.1 } };
  return { bones };
}

function find(
  led: readonly ILedGaze[],
  yaw: (second: number, left: boolean) => number,
  coupled: boolean = true,
  held: number = 0,
): readonly IGazeShift[] {
  const window: IFaceSource.IEyes = { index: 0, start: 0, end: 10, coupled, doubled: 0, held };
  return findGazeShifts({ eyes: [window], led }, { start: 0, end: 10 },
    ({ filmSecond, side }) => eyes(yaw(filmSecond, side === "left")));
}

/** Away to 40 degrees over 0.3 seconds from the second one, and back by the sixth. */
function look(second: number): number {
  return 40 * Math.max(0, Math.min(1, (second - 2) / 0.3, (6 - second) / 0.3));
}

describe("findGazeShifts", () => {
  test("a look is one shift away as it starts and one back that is over as it ends", () => {
    const [away, back, ...rest] = find([{ start: 2, end: 6 }], look);
    assert.deepEqual(rest, []);
    assert.ok(away!.onset === 2 && nclose(away!.degrees, 40, 1e-9));
    assert.ok(back!.onset > 5.9 && back!.onset < 6 && nclose(back!.degrees, 40, 1e-9));
  });

  test("a target that follows at once takes the shift over from the one before it", () => {
    const shifts = find([{ start: 2, end: 4 }, { start: 4, end: 6 }],
      // Each target is taken as its look starts, so the incoming side still sees the one before.
      (second, left) => second < 2 || (second === 2 && left) || second > 6 || (second === 6 && !left) ? 0
        : second < 4 || (second === 4 && left) ? 40 : -10);
    assert.deepEqual(shifts.map(({ degrees }) => Math.round(degrees)), [40, 50, 10]);
    assert.deepEqual(shifts.slice(0, 2).map(({ onset }) => onset), [2, 4]);
  });

  test("a look stated by its arrival leaves so as to be there by then", () => {
    const [away] = find([{ start: 1.9, end: 6, arrival: 2 }], (second) => second < 2 ? 0 : 25);
    assert.ok(nclose(away!.onset, 2 - 0.021 - 0.0022 * 25, 1e-9));
  });

  test("a performer whose blinks follow no shift is not read", () => {
    assert.deepEqual(find([{ start: 2, end: 6 }], () => assert.fail("The performer was read."), false), []);
    assert.equal(find([{ start: 2, end: 6 }], look, false, 0.2).length, 2);
  });
});
