import type { IAutoMovieViewPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { makeCylinderPart } from "../../test/geometry/makeCylinderPart";
import { humanGlutealCutRecords } from "./humanGlutealCutRecords";

test("a tilted cut retains the transverse ellipse and detects a missing crossing after phase zero", (): void => {
  const cylinder: IAutoMovieViewPart = makeCylinderPart(
    "tilted",
    [0, 0, 0],
    [60, 80, 0],
    [0, 0, 1],
    10,
    [0, 25, 50, 75, 100],
  );
  assert.equal(cylinder.fullness.kind, "top");
  const plain: IAutoMovieViewPart = {
    ...cylinder,
    fullness: { kind: "top", shoulders: cylinder.fullness.shoulders },
  };
  // A 3:4:5 axis projects this radius to 12.5 mm along the horizontal cut.
  for (const part of [plain, cylinder]) {
    const middle = humanGlutealCutRecords(part, 40, 64);
    assert.ok(middle.success);
    assert.equal(middle.value.length, 64);
    for (const { point: [x, z] } of middle.value)
      assert.ok(Math.abs(Math.hypot((x - 30) * 0.8, z) - 10) < 1e-9);
    const end = humanGlutealCutRecords(part, 5, 64);
    assert.ok(!end.success);
    assert.match(end.errors[0]!.reason, /0 discovered crossings at phase 1\./);
  }
});
