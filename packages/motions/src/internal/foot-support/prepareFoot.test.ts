import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { HumanFootRotation } from "./HumanFootRotation";
import { STAND_TOE_OUT } from "./STAND_TOE_OUT";
import { humanFootHeading } from "./humanFootHeading";
import { humanFootPitch } from "./humanFootPitch";
import { humanFootRoll } from "./humanFootRoll";
import { prepareFoot } from "./prepareFoot";

describe("prepareFoot", async () => {
  const body = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}, {}).entry;

  test("places the ankle at the rest offset turned by the yaw over the floor, the foot toed out", () => {
    const placed = prepareFoot(body, "left").placed(entry, 30, 0.05);
    assert.equal(placed.type, "placed");
    if (placed.type !== "placed") return;
    assert.deepEqual(
      placed.placement.ankle,
      prepareHumanFramePoint({ origin: { ...entry.posture.root, y: 0.05 }, yaw: 30 })(body.rest[AutoMovieEngineBoneIndex.leftFoot]!),
    );
    assert.deepEqual(placed.placement.rotation, HumanFootRotation(30 + STAND_TOE_OUT, 0));
    assert.deepEqual(placed.contact, prepareHumanFootOffset(body, "left", "mtp")());
    const right = prepareFoot(body, "right").placed(entry, 30, 0.05);
    if (right.type === "placed") assert.deepEqual(right.placement.rotation, HumanFootRotation(30 - STAND_TOE_OUT, 0));
  });

  test("plants the foot on its lowest socket at the entry foot's attitude", () => {
    const socket = (y: number) => ({ point: { x: 0, y, z: 0 } }) as unknown as IAutoMovieMotionHumanFoot.ISocket;
    const points = [socket(0.03), socket(0.01), socket(0.02)];
    const planted = prepareFoot(body, "right").planted(entry, points, 5);
    assert.equal(planted.type, "planted");
    if (planted.type !== "planted") return;
    const rotation = entry.feet.right.rotation;
    assert.equal(planted.pivot, points[1]);
    assert.equal(planted.heading, humanFootHeading(rotation));
    assert.equal(planted.pitch, humanFootPitch(rotation));
    assert.equal(planted.roll, humanFootRoll(rotation));
    assert.equal(planted.toes, 5);
  });

  test("retains the held socket on a level sole but follows a real rocker", () => {
    const foot: ReturnType<typeof prepareFoot> = prepareFoot(body, "left");
    const heel: IAutoMovieMotionHumanFoot.ISocket = {
      socket: "heel",
      point: { x: 0, y: 0, z: 0 },
    };
    const toe: IAutoMovieMotionHumanFoot.ISocket = {
      socket: "toe",
      point: { x: 0, y: Number.EPSILON / 2, z: 0.25 },
    };
    const held: typeof entry = {
      ...entry,
      supports: [{ part: "leftFoot", kind: "plant", socket: "toe", support: { kind: "ground" } }],
    };
    const flat: ReturnType<typeof foot.planted> = foot.planted(held, [heel, toe], 0);
    assert.ok(flat.type === "planted" && flat.pivot === toe);
    const raised: IAutoMovieMotionHumanFoot.ISocket = {
      ...toe,
      point: { ...toe.point, y: 0.001 },
    };
    const rolled: ReturnType<typeof foot.planted> = foot.planted(held, [heel, raised], 0);
    assert.ok(rolled.type === "planted" && rolled.pivot === heel);
  });
});
