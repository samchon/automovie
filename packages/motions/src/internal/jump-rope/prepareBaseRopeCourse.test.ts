import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareBaseRopeCourse } from "./prepareBaseRopeCourse";

describe("prepareBaseRopeCourse", () => {
  test("a bar translating with a vertical component is refused at its velocity", async () => {
    const body = await humanFixtureBody("m-average");
    const velocity: IAutoMovieVector3 = { x: 0.4, y: 0.1, z: 0 };
    const refused = prepareBaseRopeCourse(
      motionActionContext(body, {}, { props: [rope(velocity)] }),
      { type: "rope", line: { type: "site", entity: "rope", site: "bar" }, rise: 1 },
      ["left", "right"],
      0,
    );
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.axis, "route.line");
    assert.deepEqual(refused.errors[0]!.value, velocity);
  });

  test("a level translation passes the velocity gate to the foot-lock entry", async () => {
    const body = await humanFixtureBody("m-average");
    const refused = prepareBaseRopeCourse(
      motionActionContext(body, {}, { props: [rope({ x: 0.4, y: 0, z: 0 })] }),
      { type: "rope", line: { type: "site", entity: "rope", site: "bar" }, rise: 1 },
      ["left", "right"],
      0,
    );
    // A standing climber cannot board a moving bar, which is the next gate.
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.axis, "base");
  });
});

/** A fixed vertical rope prop translating at a constant velocity. */
function rope(velocity: IAutoMovieVector3): IAutoMovieMotionHumanProp {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0.4 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  return {
    subject: "rope",
    frame,
    points: {},
    fixed: true,
    affordances: [{
      id: "bar",
      kind: "bar",
      frame: {
        translation: { x: 0, y: 2, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      extent: null,
      length: 3,
    }],
    motion: Object.assign(
      (t: number): IAutoMovieRigidTransform => ({
        position: AutoMovieCoreVector3.addScaled(frame.position, velocity, t),
        rotation: frame.rotation,
      }),
      { velocity },
    ),
  };
}
