import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { isTrailChannels } from "./isTrailChannels";

describe("isTrailChannels", (): void => {
  const times: number[] = [0, 0.5, 1];
  const angle = {
    type: "scalar",
    id: "angle",
    label: "Opening",
    unit: "deg",
    values: [0, 45, null],
  };

  test("admits any number of channels of any quantity, none too", (): void => {
    const point = { x: 0, y: 1, z: 2 };
    assert.equal(isTrailChannels([], times), true);
    assert.equal(
      isTrailChannels(
        [
          angle,
          { ...angle, id: "force", type: "vector", space: "world", values: [point, null, point] },
          {
            ...angle,
            id: "place",
            type: "frame",
            values: [{ position: point, rotation: { ...point, w: 1 } }, null, null],
          },
          { ...angle, id: "state", type: "text", unit: "", values: ["shut", "ajar", null] },
          { ...angle, id: "gap", resolution: 0.001, values: [null, null, null] },
          // A row stored before the mark was dropped still carries it.
          { ...angle, id: "marked", values: [null, 45, null], invalid: [0] },
        ],
        times,
      ),
      true,
    );
  });

  test("refuses a channel with another number of values than times", (): void => {
    assert.equal(isTrailChannels([{ ...angle, values: [0, 45] }], times), false);
  });

  test("refuses an id used twice, no id and an unknown type", (): void => {
    assert.equal(isTrailChannels([angle, angle], times), false);
    assert.equal(isTrailChannels([{ ...angle, id: " " }], times), false);
    assert.equal(isTrailChannels([{ ...angle, type: "gait" }], times), false);
    assert.equal(isTrailChannels(undefined, times), false);
  });

  test("refuses values that are not written as the type says", (): void => {
    assert.equal(isTrailChannels([{ ...angle, values: [0, "45", 90] }], times), false);
    assert.equal(isTrailChannels([{ ...angle, type: "vector", space: "world" }], times), false);
    assert.equal(
      isTrailChannels([{ ...angle, type: "vector", values: [null, null, null] }], times),
      false,
    );
    assert.equal(isTrailChannels([{ ...angle, resolution: 0 }], times), false);
  });
});
