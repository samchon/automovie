import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_TEST_FACES } from "../test/skin-rig/HUMAN_TEST_FACES";
import { prepareHumanLipCompression } from "./prepareHumanLipCompression";

describe.each(Object.entries(HUMAN_TEST_FACES))("prepareHumanLipCompression on a %s face", (_size, { mouth }): void => {
  const margin: number = HUMAN_MOUTH_PRIOR_MUCOSA / 1000;
  const start: number = mouth.edge[1] / 1000 - margin;
  const ceiling: number = (mouth.vestibule.y + mouth.vestibule.up) / 1000;
  const width: number = mouth.vestibule.width / 1000;
  const y: number = (mouth.edge[1] + 2) / 1000;
  const z: number = 0.005;
  const x0: number = mouth.vestibule.x / 1000 + 0.008;
  const x1: number = mouth.vestibule.x / 1000 + 0.010;
  const relief = prepareHumanLipCompression(mouth, [x0, y, 0, x1, y, z]);

  test("nothing is relieved outside the vestibule or ahead of the rest", (): void => {
    assert.equal(relief(0, x0 - 0.004, start - 0.01, 0), 0);
    assert.equal(relief(0, x0 - 0.004, ceiling + 0.01, 0), 0);
    assert.equal(relief(0, x0 - 0.004, y, width + 0.01), 0);
    assert.equal(relief(0, x0 + 0.002, y, 0), 0);
  });

  test("a farther retreat takes more relief, always less than itself", (): void => {
    let previous: readonly [number, number] = [0, 0];
    for (let k: number = 1; k <= 10; ++k) {
      const retreat: number = 0.002 + k * 0.0005;
      const next: readonly [number, number] = [relief(0, x0 - retreat, y, 0), relief(1, x1 - retreat, y, z)];
      next.forEach((value, v): void =>
        assert.ok(value > previous[v]! && value < retreat, `vertex ${v} takes ${value} of ${retreat} after ${previous[v]}`));
      previous = next;
    }
  });

  test("both sides take the same, whatever was asked before", (): void => {
    const first: number = relief(1, x1 - 0.005, y, z);
    assert.ok(first > 0);
    assert.equal(relief(1, x1 - 0.005, y, -z), first);
    relief(0, x0 - 0.007, y, 0);
    relief(1, x1 - 0.002, y, z);
    assert.equal(relief(1, x1 - 0.005, y, z), first);
  });
});
