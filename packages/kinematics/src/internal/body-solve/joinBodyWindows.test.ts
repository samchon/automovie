import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { joinBodyWindows } from "./joinBodyWindows";

describe("joinBodyWindows", () => {
  const first = { from: 0, to: 1 }, second = { from: 2, to: 3 }, third = { from: 4, to: 5 };

  it("leaves windows apart that share no freedom", () => {
    assert.deepEqual(joinBodyWindows([first, second], [{ time: 0.5, free: ["palm"] }, { time: 2.5, free: [] }, { time: 1.5, free: ["bar"] }]),
      [{ windows: [first], free: ["palm"] }, { windows: [second], free: [] }]);
  });

  it("joins windows through a freedom, also by way of a third one", () => {
    const joined = joinBodyWindows([first, second, third],
      [{ time: 0, free: ["palm"] }, { time: 3, free: ["bar"] }, { time: 4.5, free: ["bar", "palm"] }]);
    assert.deepEqual(joined.map(({ windows }) => windows), [[first, second, third]]);
    assert.deepEqual([...joined[0]!.free].sort(), ["bar", "palm"]);
  });
});
