import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { auditStanceMotion } from "../../../../../tooling/test-runner/src/support/motions/auditStanceMotion";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootSockets } from "../foot-support/prepareHumanFootSockets";
import { prepareHumanAuditHeldSole } from "./prepareHumanAuditHeldSole";

describe("prepareHumanAuditHeldSole", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The average man's quiet stance.
  const still: IAutoMovieResolvedBones = auditStanceMotion(body).bones("a")(0);
  const foot: IAutoMovieResolvedBone = still[AutoMovieEngineBoneIndex.leftFoot]!;
  const sole: IAutoMovieMotionHumanFoot.ISocket[] = prepareHumanFootSockets(body, "left")(still);

  test("places a declared rest-frame point by the displayed foot", () => {
    const declared: IAutoMovieVector3 = { x: 0, y: -0.05, z: 0.1 };
    const expected: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      foot.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(foot.worldRotation, declared),
    );
    for (const socket of [declared, { type: "point", point: declared }] as const)
      assert.deepEqual(prepareHumanAuditHeldSole(body, "left", socket)(still), {
        key: "contact",
        point: expected,
      });
    // The ankle's own origin is the displayed joint.
    assert.deepEqual(
      prepareHumanAuditHeldSole(body, "left", { x: 0, y: 0, z: 0 })(still).point,
      foot.worldPosition,
    );
  });

  test("reads a named socket by its shorthand or its tag", () => {
    for (const name of ["heel", "ball", "toe"] as const) {
      const expected = { key: name, point: sole.find((s) => s.socket === name)!.point };
      assert.deepEqual(prepareHumanAuditHeldSole(body, "left", name)(still), expected);
      assert.deepEqual(
        prepareHumanAuditHeldSole(body, "left", { type: "named", name })(still),
        expected,
      );
    }
  });

  test("reads the lowest socket undeclared, the heel winning a micrometre tie", () => {
    const lowest = prepareHumanAuditHeldSole(body, "left", undefined)(still);
    assert.ok(sole.some((s) => s.socket === lowest.key));
    assert.ok(sole.every((s) => lowest.point.y <= s.point.y + 1e-6));
    // Equal heights tie, and the heel, listed first, keeps the contact.
    const level = prepareHumanAuditHeldSole(body, "left", undefined, () => 0)(still);
    assert.equal(level.key, "heel");
    // The given plane ranks the sockets: measured against a plane rising
    // toward the heel, the toe of a foot facing +Z is the lowest.
    const toeDown = prepareHumanAuditHeldSole(body, "left", undefined, (p) => -p.z)(still);
    assert.equal(toeDown.key, "toe");
  });

  test("reads the body's socket frames once at preparation", () => {
    let reads: number = 0;
    const sockets = new Proxy(body.surfaces.sockets, {
      get(target, key, receiver) {
        ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const observed: IAutoMovieMotionHumanBody = {
      ...body,
      surfaces: { ...body.surfaces, sockets },
    };
    for (const declared of [undefined, "ball", { x: 0, y: 0, z: 0.1 }] as const) {
      reads = 0;
      const held = prepareHumanAuditHeldSole(observed, "left", declared);
      const prepared: number = reads;
      assert.equal(prepared, 3);
      for (let i: number = 0; i < 4; ++i) held(still);
      assert.equal(reads, prepared);
    }
  });
});
