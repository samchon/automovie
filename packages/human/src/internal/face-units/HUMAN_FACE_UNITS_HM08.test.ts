import assert from "node:assert/strict";
import { test } from "vitest";

import { decodeHumanFaceUnits } from "./decodeHumanFaceUnits";
import { HUMAN_FACE_UNITS_HM08 } from "./HUMAN_FACE_UNITS_HM08";
import type { IHumanFaceUnits } from "./IHumanFaceUnits";

const UNITS: IHumanFaceUnits = decodeHumanFaceUnits(HUMAN_FACE_UNITS_HM08);

function landmark(name: string): readonly number[] {
  const point: readonly number[] | undefined = UNITS.landmarks.get(name);
  if (point === undefined) throw new Error(`HM08 has no landmark ${name}`);
  return point;
}

test("places labrale inferius on HM08's lower vermilion line", () => {
  // The lower lip's outer median profile, top down: the region's median
  // vertices from the stomion down to the sublabiale, without the cavity,
  // the fissure's rim or the teeth.
  const stomion: readonly number[] = landmark("stomion");
  const sublabiale: readonly number[] = landmark("sublabiale");
  const profile: number[][] = [];
  for (let v: number = 0; v < UNITS.teethStart; ++v) {
    const x: number = UNITS.positions[3 * v]!;
    const y: number = UNITS.positions[3 * v + 1]!;
    const z: number = UNITS.positions[3 * v + 2]!;
    if (
      Math.abs(z) < 1e-6 &&
      (UNITS.flags[v]! & 3) === 0 &&
      y < stomion[1]! &&
      y >= sublabiale[1]! - 1e-6
    )
      profile.push([x, y, z]);
  }
  profile.sort((a: number[], b: number[]): number => b[1]! - a[1]!);

  // Farkas li is the median point of the lower vermilion line. Below the
  // lip's most anterior point the vermilion faces forward. The line is its
  // last vertex before the profile runs farther back than down, into the
  // labiomental fold.
  let k: number = 0;
  for (let i: number = 1; i < profile.length; ++i)
    if (profile[i]![0]! > profile[k]![0]!) k = i;
  while (
    k + 1 < profile.length &&
    profile[k]![1]! - profile[k + 1]![1]! >= profile[k]![0]! - profile[k + 1]![0]!
  )
    ++k;
  const line: number[] = profile[k]!;
  const li: readonly number[] = landmark("labraleInferius");
  for (let axis: number = 0; axis < 3; ++axis)
    assert.ok(
      Math.abs(li[axis]! - line[axis]!) < 1e-6,
      `labrale inferius [${li.join(", ")}] is not the vermilion line [${line.join(", ")}]`,
    );
});
