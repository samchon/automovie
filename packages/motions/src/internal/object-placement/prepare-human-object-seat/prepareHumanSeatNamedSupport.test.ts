import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { qclose } from "../../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanSeatNamedSupport } from "./prepareHumanSeatNamedSupport";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const SCALE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

const SEAT: IAutoMovieAffordance = {
  id: "saddle",
  kind: "seat",
  frame: { translation: { x: 0, y: 0.8, z: 0 }, rotation: IDENTITY, scale: SCALE },
  extent: null,
};

const HANDLE: IAutoMovieAffordance = {
  id: "gripLeft",
  kind: "bar",
  frame: { translation: { x: 0.3, y: 1.0, z: 0.4 }, rotation: IDENTITY, scale: SCALE },
  extent: null,
  aperture: 0.032,
};

describe("prepareHumanSeatNamedSupport", () => {
  test("returns undefined when unnamed, transforms named support into world coordinates, and refuses unknown ids", () => {
    assert.equal(
      prepareHumanSeatNamedSupport([SEAT, HANDLE], SEAT, "handholds", "left", undefined),
      undefined,
    );

    const bound = prepareHumanSeatNamedSupport(
      [SEAT, HANDLE],
      SEAT,
      "handholds",
      "left",
      "gripLeft",
    )!;
    assert.equal(bound.id, "gripLeft");

    const turn90 = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const world = bound.frame({ position: { x: 10, y: 0, z: 5 }, rotation: turn90 });
    // +90 deg yaw rotates (0.3, 1.0, 0.4) -> (0.4, 1.0, -0.3) + (10, 0, 5) = (10.4, 1.0, 4.7).
    assert.ok(vclose(world.position, { x: 10.4, y: 1.0, z: 4.7 }, 1e-12));
    assert.ok(qclose(world.rotation, turn90, 1e-12));
    assert.equal(world.aperture, 0.032);

    assert.throws(
      () =>
        prepareHumanSeatNamedSupport([SEAT, HANDLE], SEAT, "footrests", "right", "missingPeg"),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.axis === "footrests" &&
        err.value === "missingPeg",
    );
  });
});
