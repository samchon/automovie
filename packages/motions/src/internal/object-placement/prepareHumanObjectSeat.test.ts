import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanObjectSeat } from "./prepareHumanObjectSeat";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const SCALE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

function seatAffordance(id: string, z: number): IAutoMovieAffordance {
  return {
    id,
    kind: "seat",
    frame: {
      translation: { x: 0, y: 0.45, z },
      rotation: IDENTITY,
      scale: SCALE,
    },
    extent: null,
    depth: 0.42,
    back: 12,
  };
}

describe("prepareHumanObjectSeat", () => {
  test("selects the sole or named seat affordance and transforms seat position, yaw, depth, back, and carrier metadata", () => {
    const readChair = prepareHumanObjectSeat(
      { affordances: [seatAffordance("cushion", 0.1)] },
      undefined,
      "chair-1",
    );
    const placed = readChair({
      position: { x: 2, y: 0, z: 3 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
    });

    // +90 deg yaw rotates (0, 0.45, 0.1) to (0.1, 0.45, 0) + (2, 0, 3) = (2.1, 0.45, 3).
    assert.ok(vclose(placed.at, { x: 2.1, y: 0.45, z: 3 }, 1e-12));
    assert.ok(nclose(placed.yaw, 90, 1e-9));
    assert.equal(placed.depth, 0.42);
    assert.equal(placed.back, 12);
    assert.equal(placed.carrier, "chair-1");
    assert.equal(placed.point, "cushion");
  });

  test("refuses objects with zero seats, ambiguous unnamed seats, or unknown seat ids", () => {
    assert.throws(
      () => prepareHumanObjectSeat({ affordances: [] }),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "seat",
    );
    const bench = {
      affordances: [seatAffordance("left", -0.3), seatAffordance("right", 0.3)],
    };
    assert.throws(
      () => prepareHumanObjectSeat(bench),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.axis === "seat" &&
        err.feasible?.kind === "alternatives" &&
        err.feasible.values.length === 2,
    );
    assert.throws(
      () => prepareHumanObjectSeat(bench, "middle"),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "seat",
    );
    assert.equal(prepareHumanObjectSeat(bench, "right")({ at: { x: 0, y: 0, z: 0 }, yaw: 0 }).at.z, 0.3);
  });
});
