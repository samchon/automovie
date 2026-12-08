import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanAimHeights } from "../human-performance-aim/readHumanAimHeights";
import { prepareCheckHumanReach } from "../reach-placement/prepareCheckHumanReach";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readHumanGuardStance } from "./readHumanGuardStance";
import { readVirtualHumanGuardContact } from "./readVirtualHumanGuardContact";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

/** The point `range` ahead of the root along the stance's line at `height`. */
function ahead(
  context: IAutoMovieMotionHumanActionContext,
  height: number,
  range: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    { x: context.entry.posture.root.x, y: height, z: context.entry.posture.root.z },
    AutoMovieEngineVector3.scale(readHumanGuardStance(context).line, range),
  );
}

/** The two limbs' roots' farthest distance from a point, on the entry. */
function farthest(
  context: IAutoMovieMotionHumanActionContext,
  limb: "Arm" | "Leg",
  point: IAutoMovieVector3,
): number {
  return Math.max(
    ...(["left", "right"] as const).map((side) =>
      AutoMovieEngineVector3.distance(
        prepareCheckHumanReach(context.body, `${side}${limb}`)(context.entry.posture, point).root,
        point,
      ),
    ),
  );
}

/** The point's distance ahead of the root along the stance's line. */
function along(context: IAutoMovieMotionHumanActionContext, point: IAutoMovieVector3): number {
  return AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(point, context.entry.posture.root),
    readHumanGuardStance(context).line,
  );
}

describe("readVirtualHumanGuardContact", () => {
  test("stands an arm's virtual opponent on the middle line where the farther shoulder reaches it with nine tenths of the arm, facing the striker", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {}, { at: { x: 1, y: 0, z: -2 }, yaw: 30 });
    const target = readVirtualHumanGuardContact(context);
    assert.equal(target.type, "world");
    const m = body.measure;
    const height: number = readHumanAimHeights(body).middle;
    const point: IAutoMovieVector3 = target.transform.position;
    assert.ok(vclose(point, ahead(context, height, along(context, point)), 1e-9));
    assert.ok(Math.abs(farthest(context, "Arm", point) - 0.9 * (m.upperArm + m.forearm)) < 1e-9);
    assert.ok(
      vclose(
        AutoMovieEngineQuaternion.rotateVector(target.transform.rotation, { x: 0, y: 1, z: 0 }),
        AutoMovieEngineVector3.scale(readHumanGuardStance(context).line, -1),
        1e-9,
      ),
    );
  });

  test("raises the point to each shadow line's height and keeps a given range", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {});
    const heights = readHumanAimHeights(body);
    for (const line of ["low", "middle", "high"] as const) {
      const target = readVirtualHumanGuardContact(context, { at: { kind: "none", line, range: 0.7 } });
      assert.equal(target.type, "world");
      assert.ok(vclose(target.transform.position, ahead(context, heights[line], 0.7), 1e-12), line);
    }
  });

  test("stands a leg's virtual opponent where the farther hip reaches it with nine tenths of the leg, beyond the arm's", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {});
    const m = body.measure;
    const height: number = readHumanAimHeights(body).middle;
    const kick = readVirtualHumanGuardContact(context, { at: { kind: "none" }, limb: "leg" });
    const punch = readVirtualHumanGuardContact(context, { at: { kind: "none" }, limb: "arm" });
    assert.equal(kick.type, "world");
    assert.equal(punch.type, "world");
    const point: IAutoMovieVector3 = kick.transform.position;
    assert.ok(vclose(point, ahead(context, height, along(context, point)), 1e-9));
    assert.ok(Math.abs(farthest(context, "Leg", point) - 0.9 * (m.thigh + m.shank)) < 1e-9);
    assert.ok(along(context, point) > along(context, punch.transform.position));
  });
});
