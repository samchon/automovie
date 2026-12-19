import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import { AutoMovieArchetypeFrame } from "../../models/core/AutoMovieArchetypeFrame";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { readArchetypeDirection } from "./internal/readArchetypeDirection";
import { spanArchetypeParts } from "./internal/spanArchetypeParts";

describe("an ATM", (): void => {
  test("lays its upright screen on the cabinet's outer face", (): void => {
    for (const seed of [1, 2, 3]) {
      const atm = requireArchetypeFixture(
        AutoMovieArchetypeAtm.create({}, seed),
      );
      const screen = atm.affordance("screen");
      assert.equal(screen.kind, "surface");
      assert.ok(
        Math.abs(AutoMovieArchetypeFrame.axis(screen.frame, "y").z - 1) <=
          1e-9,
        `screen faces +Z at seed ${seed}`,
      );
      const front: number = spanArchetypeParts(
        atm,
        null,
        readArchetypeDirection(atm, "z"),
      )[1];
      assert.ok(screen.frame.translation.z <= front + 1e-9);
    }
  });

  // NCR's 381 mm screen diagonal, on the cabinet's front at z = 0.4 m.
  test("splits the screen's 15 in diagonal on the front face", (): void => {
    const screen = requireArchetypeFixture(
      AutoMovieArchetypeAtm.create({}, 1),
    ).affordance("screen");
    const width: number = screen.width! * 1000;
    const depth: number = screen.depth! * 1000;
    assert.ok(Math.abs(width * width + depth * depth - 381 * 381) <= 0.5);
    assert.ok(Math.abs(screen.frame.translation.z - 0.4) <= 1e-9);
  });
});
