import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanLocomotion } from "../../../locomotion/AutoMovieMotionHumanLocomotion";
import { HumanAidWalk } from "./HumanAidWalk";

describe("HumanAidWalk", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const rodAlongZ = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);

  /**
   * Stage the ordinary and braced cane with the same physical grip.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The ordinary pause remains available, the braced station separates planting from loading, and a floating entry refuses.
   * @evidence contracts/development/testing.md#behavioral-verification The braced station plays through the public aidWalk and prepareAidTrack entries on a stored body and a typed cane.
   * @evidence contracts/development/testing.md#independent-expectations The given durations place aid contact at 0.78 s, loading at 0.96 s and unloading at 2 s. The same grip persists between those events and during the pause.
   */
  test("stages a synchronized cane track and body gait with ordinary and braced stations", async () => {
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

    const braced: IAutoMovieMotionHumanAidWalk = {
      ...params,
      stations: [{
        x: 0, z: 0.22, duration: 1.6, pause: 0.3,
        brace: { advance: 0.38, settle: 0.18, lead: 0.52, load: 0.2 },
      }],
    };
    const offset: number = 7;
    const course = AutoMovieMotionHumanLocomotion.prepareAidTrack(start, braced, offset);
    const staged: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanLocomotion.aidWalk(
      motionActionContext(body, braced, { props: [{ ...cane, motion: course }], offset }),
    );
    assert.ok(nclose(staged.events.find(({ name }) => name === "aidPlant1")!.time, 0.78));
    assert.ok(nclose(staged.events.find(({ name }) => name === "aidLoad1")!.time, 0.96));
    assert.ok(nclose(staged.events.find(({ name }) => name === "aidUnload1")!.time, 2));
    const windows = staged.contacts.filter(({ part, kind }) =>
      part === "rightHand" && kind === "grip",
    );
    assert.equal(windows.length, 3);
    assert.ok(windows.every(({ support }) =>
      support.kind === "prop" && support.subject === "cane" && support.carries === false,
    ));
    assert.equal(windows[0]!.load, undefined);
    assert.equal(windows[1]!.load, 0.2);
    assert.equal(windows[2]!.load, undefined);
    assert.ok(nclose(windows[0]!.end, windows[1]!.start));
    assert.ok(nclose(windows[1]!.end, windows[2]!.start));
    assert.ok(nclose(windows[1]!.start * staged.end, 0.96));
    assert.ok(nclose(windows[1]!.end * staged.end, 2));
    assert.ok(vclose(course(offset + 0.78).position, course(offset + 1.5).position, 1e-9));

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

  /**
   * Each aid's braced course reaches the authored station before its steps.
   *
   * @evidence contracts/development/testing.md#behavioral-verification The public track reader is bound for all three old aid kinds and an invalid second-step span.
   * @evidence contracts/development/testing.md#independent-expectations A two-second station opens with the existing 0.5 s ready span. After its authored 0.4 s aid advance, each kind stays at the same floor mark.
   */
  test("keeps cane, walker and crutch at the authored braced mark", () => {
    const frame = { position: { x: 0, y: 0, z: 0 }, rotation: identity };
    for (const kind of ["cane", "walker", "crutch"] as const) {
      const station: IAutoMovieMotionHumanAidWalk.IStation = {
        x: 0, z: 0.3, duration: 2,
        brace: { advance: 0.4, settle: 0.2, lead: 0.7, load: 0.3 },
      };
      const track = AutoMovieMotionHumanLocomotion.prepareAidTrack(frame, {
        prop: kind, kind, stations: [station],
      });
      for (const time of [0.9, 1.2, 2.5])
        assert.ok(vclose(track(time).position, { x: 0, y: 0, z: 0.3 }, 1e-9), kind);
      assert.throws(
        () => AutoMovieMotionHumanLocomotion.prepareAidTrack(frame, {
          prop: kind, kind, stations: [{ ...station, brace: { ...station.brace!, lead: 1.5 } }],
        }),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" && error.axis === "stations[0].brace.lead",
      );
    }
  });
});
