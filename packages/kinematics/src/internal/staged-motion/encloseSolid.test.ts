import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { ILinkRates } from "./ILinkRates";
import type { ISolidSize } from "./ISolidSize";
import { MotionBox } from "./MotionBox";
import { encloseSolid } from "./encloseSolid";
import { mapLink } from "./mapLink";

describe("encloseSolid and mapLink slab/boxesOnly parity", (): void => {
  test("boxesOnly produces bit-for-bit identical least/most boxes and full mode keeps speed, turn, acceleration, and spin", (): void => {
    const begin: AutoMovieKinematicsTreeSweep.ISweep = {
      frames: Float64Array.of(0.2, 0.5, -0.3, 0, 0, 0, 1),
      velocities: Float64Array.of(0.4, -0.2, 0.3, 15, -20, 10),
      derivatives: null,
      mass: null,
    };
    const end: AutoMovieKinematicsTreeSweep.ISweep = {
      frames: Float64Array.of(0.6, 0.4, 0.1, 0.1, 0.2, -0.1, Math.sqrt(1 - 0.06)),
      velocities: Float64Array.of(0.2, 0.1, -0.3, -5, 10, 25),
      derivatives: null,
      mass: null,
    };
    const size: ISolidSize = {
      points: Float64Array.of(-0.1, -0.2, -0.3, 0.25, 0.15, 0.2, 0.05, -0.1, 0.35),
      radius: 0.04,
      disc: { axis: { x: 0, y: 1, z: 0 }, radius: 0.08 },
      lever: 0.45,
      arm: 0.4,
    };
    const rates: ILinkRates = {
      place: Float64Array.of(0, 1.2, 3.4, 5.6, 8.9),
      turn: Float64Array.of(0, 0.8, 1.5, 2.2, 4.1),
      spin: 1.7,
    };

    const fullMaps = mapLink(begin, end, 0, 0.5, false);
    const boxMaps = mapLink(begin, end, 0, 0.5, true);
    assert.equal(fullMaps.places.length, 4);
    assert.equal(boxMaps.places.length, 4);
    for (let k: number = 0; k < 4; ++k)
      assert.deepEqual([...boxMaps.places[k]!], [...fullMaps.places[k]!]);
    assert.equal(boxMaps.rates.length, 0);
    assert.equal(boxMaps.changes.length, 0);

    const fullBox = new MotionBox();
    const onlyBox = new MotionBox();
    encloseSolid(size, fullMaps, rates, fullBox, false);
    encloseSolid(size, boxMaps, rates, onlyBox, true);
    assert.deepEqual([...onlyBox.least], [...fullBox.least]);
    assert.deepEqual([...onlyBox.most], [...fullBox.most]);
    assert.ok(fullBox.speed > 0 && fullBox.turn > 0 && fullBox.acceleration > 0 && fullBox.spin > 0);
    assert.equal(onlyBox.speed, 0);
    assert.deepEqual([onlyBox.turn, onlyBox.acceleration, onlyBox.spin], [0, 0, 0]);
  });

  test("a sphere on x = 4t(1-t) stays inside both boxes including at the reversal", () => {
    const at = (speed: number): AutoMovieKinematicsTreeSweep.ISweep => ({
      frames: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
      velocities: Float64Array.of(speed, 0, 0, 0, 0, 0),
      mass: null, derivatives: null,
    });
    const size: ISolidSize = {
      points: Float64Array.of(0, 0, 0), radius: 0.25, disc: null, lever: 0.25, arm: 0,
    };
    const rates: ILinkRates = {
      place: Float64Array.of(0, 4, 8, 0, 0), turn: new Float64Array(5), spin: 0,
    };
    for (const only of [false, true]) {
      const box = new MotionBox();
      encloseSolid(size, mapLink(at(4), at(-4), 0, 1, only), rates, box, only);
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        for (const [axis, centre] of [4 * t * (1 - t), 0, 0].entries()) {
          assert.ok(box.least[axis]! <= centre - size.radius);
          assert.ok(box.most[axis]! >= centre + size.radius);
        }
      }
      assert.ok(box.most[0]! <= 1.25 + 1e-10);
      if (!only) {
        assert.ok(box.speed >= 4 && box.speed < 4 + 1e-10);
        assert.ok(box.acceleration >= 8 && box.acceleration < 8 + 1e-10);
      }
    }
  });
});
