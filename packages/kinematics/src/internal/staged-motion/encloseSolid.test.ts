import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { curveVariation } from "../least-work/curveVariation";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { ILinkRates } from "./ILinkRates";
import type { ISolidSize } from "./ISolidSize";
import { MotionBox } from "./MotionBox";
import { encloseSolid } from "./encloseSolid";
import { mapLink } from "./mapLink";
import { measureSolid } from "./measureSolid";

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

  test("local AABB early-skip skips hull vertex scans inside an existing box and matches full scan bit-for-bit", (): void => {
    const hullPoints = Array.from({ length: 24 }, (_, i) => {
      const a = (2 * Math.PI * i) / 24;
      return { x: 0.15 * Math.cos(a), y: (i % 2 === 0 ? 0.2 : -0.2), z: 0.12 * Math.sin(a) };
    });
    const measured: ISolidSize = measureSolid({
      id: "hull",
      kind: "hull",
      material: "wood",
      transform: { position: { x: 0.02, y: -0.01, z: 0.03 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      points: hullPoints,
    });
    assert.ok(measured.bounds !== undefined);
    let vertexReads: number = 0;
    const countedPoints: Float64Array = new Proxy(measured.points, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++vertexReads;
        return Reflect.get(target, prop, target);
      },
    });
    const countedSize: ISolidSize = { ...measured, points: countedPoints };
    const unaccelerated: ISolidSize = {
      points: measured.points,
      radius: measured.radius,
      disc: measured.disc,
      lever: measured.lever,
      arm: measured.arm,
    };
    const at = (x: number, y: number, z: number): AutoMovieKinematicsTreeSweep.ISweep => ({
      frames: Float64Array.of(x, y, z, 0, 0, 0, 1),
      velocities: Float64Array.of(0.1, -0.05, 0.02, 5, -4, 3),
      derivatives: null,
      mass: null,
    });
    const rates: ILinkRates = {
      place: Float64Array.of(0, 0.2, 0.4, 0.1, 0),
      turn: Float64Array.of(1, 0.2, 0.3, 0.1, 0),
      spin: 0,
    };
    // Initial section widens the box from [-1, 1] scale; interior section stays strictly inside; final section widens +X.
    const sections = [
      mapLink(at(-1, -1, -1), at(1, 1, 1), 0, 0.2, true),
      mapLink(at(0, 0, 0), at(0.05, 0.02, -0.03), 0, 0.2, true),
      mapLink(at(1.2, 0, 0), at(1.4, 0.05, 0), 0, 0.2, true),
    ];
    const refBox = new MotionBox();
    const fastBox = new MotionBox();
    encloseSolid(unaccelerated, sections[0]!, rates, refBox, true);
    encloseSolid(countedSize, sections[0]!, rates, fastBox, true);
    const afterFirst: number = vertexReads;
    assert.ok(afterFirst > 0);
    // Strictly interior section must perform ZERO vertex reads.
    encloseSolid(unaccelerated, sections[1]!, rates, refBox, true);
    encloseSolid(countedSize, sections[1]!, rates, fastBox, true);
    assert.equal(vertexReads, afterFirst);
    assert.deepEqual([...fastBox.least], [...refBox.least]);
    assert.deepEqual([...fastBox.most], [...refBox.most]);
    // Boundary-widening section on X must scan X (and skip unchanged Y, Z) while staying bit-for-bit identical.
    encloseSolid(unaccelerated, sections[2]!, rates, refBox, true);
    encloseSolid(countedSize, sections[2]!, rates, fastBox, true);
    const deltaReads: number = vertexReads - afterFirst;
    assert.ok(deltaReads > 0 && deltaReads < afterFirst, `expected partial axis scan (${deltaReads} vs ${afterFirst})`);
    assert.deepEqual([...fastBox.least], [...refBox.least]);
    assert.deepEqual([...fastBox.most], [...refBox.most]);
  });

  test("curveVariation closed-form bounds match cubicRange across scalar and vector pieces", (): void => {
    const { cubicRange } = AutoMovieGeometryCubicPieceOperations;
    const cases: readonly (readonly [number, Float64Array])[] = [
      [1.5, Float64Array.of(3, 0, 0, 0)],
      [0.8, Float64Array.of(-2, 4, 0, 0)],
      [2, Float64Array.of(1, -6, 3, 0)],
      [1.2, Float64Array.of(0.5, -3, 4.5, -2)],
      [0, Float64Array.of(2, -5, 3, 7)],
      [1.3, Float64Array.of(1, -2, 3, -1, 0, 0, 0, 0, -4, 5, -2, 0.5)],
    ];
    for (const [seconds, coefficients] of cases) {
      const ref: Float64Array = new Float64Array(5);
      for (let off: number = 0; off < coefficients.length; off += 4) {
        for (const order of [0, 1, 2] as const) {
          const { least, greatest } = cubicRange(coefficients, off, 0, seconds, order);
          ref[order]! += Math.max(least * least, greatest * greatest);
        }
        const third: number = 6 * coefficients[off + 3]!;
        ref[3]! += third * third;
      }
      const expected: Float64Array = ref.map(Math.sqrt);
      const actual: Float64Array = curveVariation({ seconds, coefficients });
      for (let k: number = 0; k < 5; ++k)
        assert.ok(Math.abs(actual[k]! - expected[k]!) <= 1e-13 * (1 + expected[k]!), `order ${k}: ${actual[k]} vs ${expected[k]}`);
      const ratesOnly: Float64Array = curveVariation({ seconds, coefficients }, false);
      assert.equal(ratesOnly[0], 0);
      for (let k: number = 1; k < 5; ++k)
        assert.equal(ratesOnly[k], actual[k]);
    }
  });
});
