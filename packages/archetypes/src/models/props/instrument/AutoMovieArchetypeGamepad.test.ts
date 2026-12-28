import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeGamepad } from "./AutoMovieArchetypeGamepad";

describe("AutoMovieArchetypeGamepad", (): void => {
  test("lets a wide pad place its sticks beside its controls and preserves dual detail", (): void => {
    const shallow = AutoMovieArchetypeGamepad.part({
      bodyDepth: 0.05,
      stickSpread: 0.05,
    });
    readObjects({ pad: shallow }, ({ extent, site }) => {
      const bounds = extent("pad");
      assert.ok(bounds.max.x - bounds.min.x >= 0.15 - 1e-6, "full width");
      const leftStick = site("pad", "leftStick").at;
      const rightStick = site("pad", "rightStick").at;
      assert.ok(Math.abs(leftStick[0] - 0.025) <= 1e-9, "left stick spread");
      assert.ok(Math.abs(rightStick[0] + 0.025) <= 1e-9, "right stick spread");
      assert.ok(site("pad", "dPad").at[2] > leftStick[2], "dPad ahead of sticks");
      assert.ok(site("pad", "faceButtons").at[2] > rightStick[2], "face buttons ahead of sticks");
    });
    assertPartDualDetail({
      default: AutoMovieArchetypeGamepad.part(),
      shallow,
    });
  });
});
