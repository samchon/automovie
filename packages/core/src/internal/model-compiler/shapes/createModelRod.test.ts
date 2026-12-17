import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { createModelRod } from "./createModelRod";

describe("createModelRod", () => {
  it("is as thick as its weight in hickory makes it", () => {
    const shaft = createModelRod({ radius: { mass: 0.6, density: 800 } }, 0.8);
    assert.ok(nclose(shaft.volume * 800, 0.6, 1e-12));
  });

  it("refuses no weight and round ends, whose volume its length leaves out", () => {
    for (const weight of [
      { mass: 0, density: 800 },
      { mass: 1, density: 0 },
      { mass: NaN, density: 800 },
    ])
      assert.throws(() => createModelRod({ radius: weight }, 0.8), /no positive/);
    assert.throws(
      () => createModelRod({ radius: { mass: 1, density: 800 }, round: true }, 1),
      /states its radius in metres/,
    );
  });
});
