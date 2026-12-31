import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassSupport } from "./AutoMovieKinematicsMassSupport";

const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

test("four contact patches give signed reserve on both sides of the rear pressure boundary", (): void => {
  // The reference rig has a 0.895 m root, a centre 0.2 m higher and two pairs of patches.
  // Scale its rest dimensions from the 1695 mm rig to the 1629.4 mm performer.
  const scale: number = 1629.4 / 1695;
  const centre: IAutoMovieVector3 = { ...zero, y: (0.895 + 0.2) * scale };
  const contacts: AutoMovieKinematicsMassSupport.IContact[] = [0.09, -0.09].flatMap((x, side) =>
    ([[-0.04, 0.025], [0.14, 0.04]] as const).map(([z, halfWidth], part) => ({
      relation: 2 * side + part,
      corners: ([[1, -1], [-1, -1], [-1, 1], [1, 1]] as const).map(([dx, dz]) => ({
        x: (x + dx * halfWidth) * scale, y: 0, z: (z + dz * 0.02) * scale,
      })),
      normal: { ...zero, y: 1 }, friction: 0.62, habit: null, most: null, pull: 0, share: null, force: null,
    })));
  // The rear edge is 60 mm behind the unscaled root. A forward acceleration moves the pressure point back.
  const rear: number = -0.06 * scale;
  assert.equal(Math.min(...contacts.flatMap(({ corners }) => corners.map(({ z }) => z))), rear);
  for (const margin of [0.004, 0, -0.004]) {
    const z: number = -(rear + margin) * 9.81 / centre.y;
    const support = AutoMovieKinematicsMassSupport.measure({
      mass: 62, gravity: { ...zero, y: -9.81 }, centre, acceleration: { ...zero, z },
      turning: zero, force: zero, moment: zero, contacts, tolerance: 0.001, loads: false,
    });
    assert.ok(support.success);
    assert.ok(Math.abs(support.value.reserve - margin) <= 0.001, JSON.stringify({ margin, reserve: support.value.reserve }));
    if (margin !== 0) assert.equal(support.value.reserve < 0, margin < 0);
  }
});
