import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { allocatePhysicalStanceAllocationOn } from "./allocatePhysicalStanceAllocationOn";
import { preparePhysicalStanceSupportClip } from "./preparePhysicalStanceSupportClip";

describe("allocatePhysicalStanceAllocationOn", () => {
  const square = (half: number): IAutoMovieVector3[] => [
    { x: -half, y: 0, z: -half },
    { x: half, y: 0, z: -half },
    { x: half, y: 0, z: half },
    { x: -half, y: 0, z: half },
  ];
  const clip = preparePhysicalStanceSupportClip();
  const point = (x: number, z: number = 0): IAutoMovieVector3 => ({ x, y: 0, z });
  const base = {
    reference: point(0),
    offset: point(0),
    support: square(1),
    shrunken: square(0.5),
  };
  const near = (actual: IAutoMovieVector3, expected: IAutoMovieVector3): void =>
    assert.ok(Math.abs(actual.x - expected.x) < 1e-12 && Math.abs(actual.z - expected.z) < 1e-12, JSON.stringify(actual));

  test("past the support, presses at the nearest edge with the trunk's offset behind it", () => {
    const out = allocatePhysicalStanceAllocationOn(clip, { ...base, capture: point(2), command: point(1.5), offset: point(0.1, 0.2) });
    near(out.pressure, point(1));
    near(out.pivot, point(0.9, -0.2));
    assert.equal(out.clamped, true);
    assert.equal(out.strategy, undefined);
  });

  test("past the support, moves the pivot outward by the hip strategy up to the command", () => {
    const input = { ...base, capture: point(2), command: point(1.5) };
    const out = allocatePhysicalStanceAllocationOn(clip, { ...input, hip: () => 0.3 });
    near(out.pivot, point(1.3));
    near(out.strategy!, point(1));
    near(allocatePhysicalStanceAllocationOn(clip, { ...input, hip: () => 0.9 }).pivot, point(1.5));
    near(allocatePhysicalStanceAllocationOn(clip, { ...input, hip: () => -0.2 }).pivot, point(0.8));
  });

  test("bounds the pivot's distance from the centre of pressure", () => {
    const out = allocatePhysicalStanceAllocationOn(clip, {
      ...base,
      capture: point(2),
      command: point(1.5),
      offset: point(0.1, 0.2),
      bound: () => 0.05,
    });
    const length: number = Math.hypot(0.1, 0.2);
    near(out.pivot, point(1 - (0.1 * 0.05) / length, (-0.2 * 0.05) / length));
  });

  test("inside the shrunken support, presses on the side away from the reference", () => {
    // The admissible part is x >= 0.2 of the shrunken square.
    const out = allocatePhysicalStanceAllocationOn(clip, { ...base, capture: point(0.2), command: point(0), offset: point(0, 0.1) });
    near(out.pressure, point(0.2, 0.1));
    near(out.pivot, point(0.2));
    assert.equal(out.clamped, true);
  });

  test("in the band, keeps the pivot on the capture point's outer side without a hip strategy", () => {
    // The pressure stops at the edge x = 1; the offset 0.3 would put the
    // pivot at 0.7, inside the capture point at 0.8.
    const out = allocatePhysicalStanceAllocationOn(clip, { ...base, capture: point(0.8), command: point(0.9), offset: point(0.3) });
    near(out.pressure, point(1));
    near(out.pivot, point(0.8));
  });

  test("in the band, trims the command past the pressure to the hip strategy's reach", () => {
    const out = allocatePhysicalStanceAllocationOn(clip, { ...base, capture: point(0.8), command: point(1.2), hip: () => 0.05 });
    near(out.pressure, point(1));
    near(out.pivot, point(1.05));
    assert.equal(out.strategy, undefined);
  });
});
