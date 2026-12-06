import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTypeText,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { everydayTypeText } from "./everydayTypeText";

describe("everydayTypeText", () => {
  test("presses each key after the 0.3 s lead, moves only the later key by a pause and refuses a trailing pause", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: IAutoMovieMotionHumanTypeText.IParams = { keyboard: "keyboard", text: "fj" };
    const keyboard: IAutoMovieMotionHumanProp = {
      subject: "keyboard",
      frame: {
        position: {
          x: 0,
          y: body.measure.shoulderHeight - body.measure.upperArm - 0.005,
          z:
            body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!.z +
            body.measure.forearm +
            0.5 * body.measure.hand,
        },
        rotation: { x: 0, y: 1, z: 0, w: 0 },
      },
      points: {},
      affordances: [
        { id: "homeRow", kind: "surface", frame: AutoMovieEngineTransform.identity(), extent: null },
        { id: "keys", kind: "surface", frame: AutoMovieEngineTransform.identity(), extent: null, width: 0.25 },
      ],
    };
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTypeText.IParams> =
      motionActionContext(body, params, { props: [keyboard] });
    const straight: IAutoMovieMotionHumanPrepared = everydayTypeText(context);
    const paused: IAutoMovieMotionHumanPrepared = everydayTypeText({
      ...context,
      params: { ...params, pauseAfter: { key: 1, duration: 0.25 } },
    });
    for (const plan of [straight, paused]) {
      assert.deepEqual(
        plan.events.map(({ name }: IAutoMovieMotionEvent): string => name),
        ["press1", "press2"],
      );
      assert.ok(nclose(plan.events[0]!.time, 0.3));
      assert.ok(plan.events[0]!.time < plan.events[1]!.time && plan.events[1]!.time < plan.end);
      assert.deepEqual(
        plan.contacts.map(({ part, kind }): [string, string] => [part, kind]),
        [
          ["leftFoot", "plant"],
          ["rightFoot", "plant"],
        ],
      );
      assert.ok(plan.contacts.every(({ start, end }): boolean => nclose(start, 0) && nclose(end, 1)));
    }
    assert.ok(nclose(paused.events[0]!.time, straight.events[0]!.time));
    assert.ok(nclose(paused.events[1]!.time - straight.events[1]!.time, 0.25));
    assert.ok(nclose(paused.end - straight.end, 0.25));
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        everydayTypeText({
          ...context,
          params: { ...params, pauseAfter: { key: 2, duration: 0.25 } },
        }),
    );
    assert.deepEqual([refusal?.kind, refusal?.axis], ["parameter", "pauseAfter.key"]);
  });
});
