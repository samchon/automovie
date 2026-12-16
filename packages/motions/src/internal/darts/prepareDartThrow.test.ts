import { requireMotionValue } from "../test/motions/requireMotionValue";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { AutoMovieMotionHumanDarts } from "../../templates/activity/sport/AutoMovieMotionHumanDarts";
import { prepareDartThrow } from "./prepareDartThrow";

function dartParams(): AutoMovieMotionHumanDarts.IThrow {
  return {
    dart: "dart",
    side: "right",
    board: { type: "site", entity: "dartboard", site: "bull" },
    flight: 0.25,
    prepare: 0.4,
    deliver: 0.2,
    follow: 0.25,
    recover: 0.35,
    ready: { rightUpperArm: [55, 0, 0], rightLowerArm: [110, 0, 0] },
    released: { rightUpperArm: [70, 0, 0], rightLowerArm: [35, 0, 0] },
    followed: { rightUpperArm: [65, 0, 0], rightLowerArm: [20, 0, 0] },
  };
}

describe("prepareDartThrow", () => {
  test("stages a 4-phase standing dart release with custody launch at release and grip termination", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext<AutoMovieMotionHumanDarts.IThrow>(
      body,
      dartParams(),
      {
        holds: { right: "dart" },
        props: [
          {
            subject: "dart",
            frame: {
              position: { x: 0, y: 1.5, z: 0.3 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
            points: {},
            affordances: [],
          },
          {
            subject: "dartboard",
            fixed: true,
            frame: {
              position: { x: 0, y: 1.73, z: 2.37 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
            points: {
              bull: {
                point: { x: 0, y: 0, z: 0 },
                normal: { x: 0, y: 0, z: -1 },
              },
            },
          },
        ],
      },
    );
    const prepared: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareDartThrow(context));

    assert.ok(Math.abs(prepared.end - 1.2) <= 1e-12);
    assert.equal(prepared.decisive, "release");
    assert.deepEqual(
      prepared.events.map((e) => [e.name, Number(e.time.toFixed(6))]),
      [
        ["ready", 0.4],
        ["release", 0.6],
        ["relax", 0.85],
      ],
    );
    assert.equal(prepared.launches?.length, 1);
    assert.equal(prepared.launches?.[0]?.prop, "dart");
    assert.ok(Math.abs((prepared.launches?.[0]?.time ?? 0) - 0.6) <= 1e-9);
    const handGrip = prepared.contacts.find((c) => c.part === "rightHand" && c.kind === "grip");
    assert.ok(handGrip !== undefined);
    assert.ok(Math.abs(handGrip.end - 0.5) <= 1e-9);
  });

  test("a launch at an absent board ends the throw with the keyed arm and no released dart", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const refused: ReturnType<typeof prepareDartThrow> = prepareDartThrow(
      motionActionContext<AutoMovieMotionHumanDarts.IThrow>(body, dartParams(), {
        holds: { right: "dart" },
        props: [{
          subject: "dart",
          frame: { position: { x: 0, y: 1.5, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          points: {},
          affordances: [],
        }],
      }),
    );
    // Only the launch names the board, and the hand never opens on a dart
    // that is not released.
    assert.ok(!refused.success && refused.value !== null);
    assert.deepEqual(refused.errors.map(({ value }: IAutoMovieMotionError): unknown => value), ["dartboard"]);
    assert.deepEqual(refused.value.launches, []);
    assert.equal(refused.value.decisive, undefined);
  });

  test("refuses a seated performer or an unheld dart", async () => {
    const body = await humanFixtureBody("m-average");
    assert.equal(readMotionFinding(prepareDartThrow(
          motionActionContext<AutoMovieMotionHumanDarts.IThrow>(body, dartParams()),
        )).axis, "dart");
    assert.equal(readMotionFinding(prepareDartThrow(
          motionActionContext<AutoMovieMotionHumanDarts.IThrow>(body, dartParams(), {
            base: { kind: "seated" },
            holds: { right: "dart" },
          }),
        )).kind, "base");
  });
});
