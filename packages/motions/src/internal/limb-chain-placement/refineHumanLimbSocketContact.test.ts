import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { TOLERANCE } from "./refine-human-limb-socket-contact/TOLERANCE";
import { refineHumanLimbSocketContact } from "./refineHumanLimbSocketContact";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** A fit read as the socket's offset along x from the anchor at the origin. */
function shown(offset: number): IAutoMovieRigidTransform {
  return { position: { x: offset, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

describe("refineHumanLimbSocketContact", () => {
  test("stops at the first pass within the socket contact tolerance", () => {
    // Each fit halves an 8 * TOLERANCE miss: 8, 4, 2, 1, then 0.5 * TOLERANCE,
    // below TOLERANCE after four fits.
    const first: number = 8 * TOLERANCE;
    let fits: number = 0;
    const nearest = refineHumanLimbSocketContact(ORIGIN, ORIGIN, ORIGIN, first, () => first / 2 ** ++fits, shown);
    assert.equal(fits, 4);
    assert.ok(Math.abs(nearest.value) < TOLERANCE);
  });

  test("keeps the closest fit and its target once a pass makes no progress", () => {
    // The first re-aim reaches 1.5 mm; the next one diverges to 3 mm.
    const misses: number[] = [0.0015, 0.003];
    const targets: IAutoMovieVector3[] = [];
    const nearest = refineHumanLimbSocketContact(
      ORIGIN,
      ORIGIN,
      { x: 1, y: 0, z: 0 },
      0.004,
      (point) => {
        targets.push(point);
        return misses[targets.length - 1]!;
      },
      shown,
    );
    assert.equal(targets.length, 2);
    assert.equal(nearest.value, 0.0015);
    assert.deepEqual(nearest.target, targets[0]);
  });
});
