import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareLocalDirection } from "../../rigid-transforms/rigidTransform/prepareLocalDirection";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import type { IModelSolid } from "../IModelSolid";
import { createModelBar } from "./createModelBar";
import { createModelRod } from "./createModelRod";
import { rimModelBar } from "./rimModelBar";
import { supportModelSolid } from "./supportModelSolid";

const KNEE: IAutoMovieVector3 = { x: 0, y: 0.55, z: 0.3 };
const FLOOR: IAutoMovieVector3 = { x: 0.1, y: 0, z: 0.6 };

/** The lowest height a flat round bar reaches. */
function lowest(from: IAutoMovieVector3, to: IAutoMovieVector3): number {
  const bar = createModelBar(from, to);
  const solid: IModelSolid = createModelRod({ radius: 0.06 }, bar.length, bar.frame);
  const down: IAutoMovieVector3 = prepareLocalDirection(bar.frame)({
    x: 0,
    y: -1,
    z: 0,
  });
  return preparePoint(bar.frame)(supportModelSolid(solid, down)).y;
}

describe("rimModelBar", () => {
  it("stands a leaning leg on the floor by its rim, on its own line", () => {
    const end: IAutoMovieVector3 = rimModelBar(KNEE, FLOOR, { radius: 0.06 });
    assert.ok(lowest(KNEE, FLOOR) < -0.01);
    assert.ok(nclose(lowest(KNEE, end), 0, 1e-12));
    const share: number = (0.55 - end.y) / 0.55;
    assert.ok(nclose(end.x, 0.1 * share, 1e-12));
    assert.ok(nclose(end.z, 0.3 + 0.3 * share, 1e-12));
  });

  it("leaves an upright post its whole length", () => {
    const foot: IAutoMovieVector3 = { ...KNEE, y: 0 };
    assert.ok(vclose(rimModelBar(KNEE, foot, { radius: 0.06 }), foot, 1e-15));
  });

  it("refuses a level bar, one too short and an end without a rim", () => {
    const level: IAutoMovieVector3 = { ...FLOOR, y: KNEE.y };
    assert.throws(() => rimModelBar(KNEE, level, { radius: 0.06 }), /too level/);
    const stub: IAutoMovieVector3 = { x: 0, y: 0.01, z: 0.3 };
    assert.throws(() => rimModelBar(stub, FLOOR, { radius: 0.06 }), /too level/);
    assert.throws(
      () => rimModelBar(KNEE, FLOOR, { radius: 0.06, round: true }),
      /flat round end/,
    );
    assert.throws(() => rimModelBar(KNEE, FLOOR, {}), /flat round end/);
  });
});
