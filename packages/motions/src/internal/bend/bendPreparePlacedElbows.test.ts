import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bendPreparePlacedElbows } from "./bendPreparePlacedElbows";

describe("bendPreparePlacedElbows", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const place = bendPreparePlacedElbows(body, [{ side: "left", direction: { x: 1, y: 0, z: 0 } }], "palm");
  const shoulder = AutoMovieEngineVector3.add(standing.root, body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!);
  const reach = (offset: { x: number; y: number; z: number }): IAutoMovieMotionHumanPosture => ({
    ...standing,
    limbs: { ...standing.limbs, leftArm: { point: AutoMovieEngineVector3.add(shoulder, offset), bend: AutoMovieEngineVector3.add(shoulder, { x: 0, y: -0.3, z: 0 }), rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  });

  test("leaves a posture whose arms have no goal", () => {
    const free: IAutoMovieMotionHumanPosture = { ...standing, limbs: { ...standing.limbs, leftArm: undefined } };
    assert.deepEqual(place(free).limbs, free.limbs);
  });

  test("places a reachable goal's elbow on its two-bone circle", () => {
    const placed = place(reach({ x: 0.05, y: -0.3, z: 0.25 })).limbs.leftArm!;
    assert.equal(placed.elbow, "placed");
    // The elbow lies outward of the shoulder, toward the chest's +X.
    assert.ok(placed.bend.x > shoulder.x - 0.05);
  });

  test("keeps the hint of a goal beyond the arm's reach", () => {
    const far = reach({ x: 0, y: 0, z: 2 });
    assert.deepEqual(place(far).limbs.leftArm, far.limbs.leftArm);
  });
});
