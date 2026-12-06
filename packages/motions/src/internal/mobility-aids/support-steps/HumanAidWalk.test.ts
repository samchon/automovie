import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanAidWalk, IAutoMovieMotionHumanProp } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HumanAidWalk } from "./HumanAidWalk";

describe("HumanAidWalk", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const rodAlongZ = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);

  test("stages a synchronized cane track and body gait with aidPlant, aidPause, and aidResume events", async () => {
    const body = await humanFixtureBody("m-average");
    const baseCtx = motionActionContext(body, {});
    const wrist = preparePoseBones(body, ["rightHand"])(baseCtx.entry.pose)[
      AutoMovieEngineBoneIndex.rightHand
    ]!.worldPosition;

    const start = {
      position: { x: wrist.x, y: 0, z: wrist.z + 0.14 },
      rotation: identity,
    };
    const params: IAutoMovieMotionHumanAidWalk = {
      prop: "cane",
      kind: "cane",
      hand: "right",
      stations: [{ x: 0, z: 0.22, duration: 1.6, pause: 0.3 }],
    };
    const track = HumanAidWalk.track(start, params, 0);
    assert.ok(vclose(track(0).position, start.position, 1e-12));
    assert.ok(
      vclose(
        track(3.0).position,
        { x: start.position.x, y: 0, z: start.position.z + 0.22 },
        1e-9,
      ),
    );

    const cane: IAutoMovieMotionHumanProp = {
      subject: "cane",
      frame: start,
      motion: track,
      points: {},
      shapes: [
        {
          id: "rod",
          material: "wood",
          kind: "capsule",
          radius: 0.015,
          halfLength: 0.07,
          transform: { position: { x: 0, y: wrist.y, z: 0 }, rotation: rodAlongZ },
        },
      ],
      affordances: [
        {
          id: "tip",
          kind: "surface",
          frame: { translation: { x: 0, y: 0, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
          extent: null,
        },
        {
          id: "grip",
          kind: "handle",
          length: 0.14,
          aperture: 0.03,
          frame: { translation: { x: 0, y: wrist.y, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
          extent: null,
        },
      ],
    };

    const plan = HumanAidWalk.plan(
      motionActionContext(body, params, { props: [cane] }),
    );
    assert.deepEqual(plan.yields, ["head"]);
    assert.ok(plan.events.some((e) => e.name === "aidPlant1"));
    assert.ok(plan.events.some((e) => e.name === "aidPause1"));
    assert.ok(plan.events.some((e) => e.name === "aidResume1"));
    assert.ok(
      plan.contacts.some(
        (c) =>
          c.part === "rightHand" &&
          c.kind === "grip" &&
          c.support.kind === "prop" &&
          c.support.subject === "cane",
      ),
    );
    assert.ok(plan.posture(plan.end).root.z > baseCtx.entry.posture.root.z + 0.1);

    const floatingStart = {
      position: { x: wrist.x, y: 0.12, z: wrist.z + 0.14 },
      rotation: identity,
    };
    const floatingCane: IAutoMovieMotionHumanProp = {
      ...cane,
      frame: floatingStart,
      motion: () => floatingStart,
    };
    assert.throws(
      () =>
        HumanAidWalk.plan(
          motionActionContext(body, params, { props: [floatingCane] }),
        ),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "prop",
    );
  });
});
