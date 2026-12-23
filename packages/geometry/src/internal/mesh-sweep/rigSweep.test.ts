import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSweep } from "@automovie/interface";

import { rigSweep } from "./rigSweep";
import type { IAutoMovieSweepRig } from "../../geometry/sweep/IAutoMovieSweepRig";

/** A straight 1 m parameter sweep of a square `size` metres wide, off its spine. */
function parameterRig(size: number): IAutoMovieSweepRig {
  const section: IAutoMovieSweep.IStation["section"] = {
    type: "polygon",
    points: [
      { x: 2 * size, y: size },
      { x: 4 * size, y: size },
      { x: 4 * size, y: 3 * size },
      { x: 2 * size, y: 3 * size },
    ],
  };
  return rigSweep({
    sweep: {
      correspondence: "parameter",
      spine: {
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
        ],
        normal: { x: 0, y: 0, z: 1 },
      },
      stations: [
        { at: 0, section },
        { at: 1, section },
      ],
    },
    preserveVolume: false,
  });
}

describe("rigSweep parameter samples", () => {
  const cell: readonly [number, number, number, number] = [0.2, 0.2, 0.1, 0.1];

  test("writes representable subnormal samples and leaves the destination intact on refusal", () => {
    const admitted: IAutoMovieSweepRig = parameterRig(1);
    const write = admitted.sample(0.5, 0.125, cell);
    admitted.seal();
    admitted.girth((): number => Number.MIN_VALUE);
    const output: Float64Array = new Float64Array(3);
    write(output, 0);
    // Both chart coordinates stay positive after multiplication by MIN_VALUE.
    assert.ok(output[0]! > 0 && output[2]! > 0);
    assert.equal(output[1], 0.5);

    const tiny: IAutoMovieSweepRig = parameterRig(0.1);
    const refused = tiny.sample(0.5, 0.125, cell);
    tiny.seal();
    tiny.girth((): number => Number.MIN_VALUE);
    const before: Float64Array = new Float64Array(6).fill(7);
    assert.throws(
      () => refused(before, 2),
      /scaled parameter sweep sample is not representable/,
    );
    assert.deepEqual(before, new Float64Array(6).fill(7));
  });

  test("keeps the prior scales and probes when a new girth overflows", () => {
    const rig: IAutoMovieSweepRig = parameterRig(1);
    rig.probe(0.5, 0.125, cell);
    rig.seal();
    const scales: Float64Array = rig.scales.slice();
    const probes: Float64Array = rig.probes.slice();
    assert.throws(
      () => rig.girth((): number => Number.MAX_VALUE),
      /scaled parameter sweep sample is not representable/,
    );
    assert.deepEqual(rig.scales, scales);
    assert.deepEqual(rig.probes, probes);
    rig.pose(null);
    assert.deepEqual(rig.scales, scales);
    assert.deepEqual(rig.probes, probes);
  });

  test("refuses a sample whose cell-weight ratio underflows", () => {
    assert.throws(
      () =>
        parameterRig(1).sample(0.5, 0.125, [
          Number.MIN_VALUE,
          Number.MAX_VALUE,
          0,
          0,
        ]),
      /parameter sweep cell weight is not representable/,
    );
  });
});

describe("rigSweep registration", () => {
  test("shares one frame and scale slot per u and refuses slots after sealing", () => {
    const rig: IAutoMovieSweepRig = parameterRig(1);
    assert.equal(rig.frame(0.25), 0);
    assert.equal(rig.frame(0.75), 1);
    assert.equal(rig.frame(0.25), 0);
    // u is clamped to the spine before it names a slot.
    assert.equal(rig.frame(-3), rig.frame(0));
    assert.equal(rig.scale(0.5), rig.scale(0.5));
    rig.seal();
    assert.throws(() => rig.frame(0.5), /a sweep rig takes no slot after it is sealed/);
  });

  test("writes each sealed frame of a straight spine at its point along the spine", () => {
    const rig: IAutoMovieSweepRig = parameterRig(1);
    rig.frame(0.25);
    rig.seal();
    // The spine runs 1 m up y; the frame's origin is a quarter of the way.
    assert.deepEqual([...rig.frames.subarray(0, 3)], [0, 0.25, 0]);
  });

  test("takes a girth factor only after sealing", () => {
    assert.throws(
      () => parameterRig(1).girth((): number => 1),
      /a sweep rig takes a girth factor only after it is sealed/,
    );
  });
});
