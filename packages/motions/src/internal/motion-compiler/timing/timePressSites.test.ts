import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartPressSites,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { timePressSites } from "./timePressSites";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
const POINT = {
  type: "world",
  transform: { position: { x: 0, y: 1, z: 0.4 }, rotation: IDENTITY },
} as const satisfies IAutoMovieMotionFrameTargetWorld;

let body: IAutoMovieMotionHumanBody;
let context: IAutoMovieMotionHumanActionContext;
beforeAll(async () => {
  body = await humanFixtureBody("m-average");
  context = motionActionContext(body, {});
});

function props(
  contacts: readonly IAutoMovieMotionHumanPartPressSites.IContact<string>[],
  extra: Partial<IAutoMovieMotionHumanPartPressSites.IProps<string>> = {},
): IAutoMovieMotionHumanPartPressSites.IProps<string> {
  return { side: "right", start: "start", contacts, ...extra };
}

describe("timePressSites", () => {
  test("resolves the row origin and refuses named instants before the action clock exists", () => {
    const timed = requireMotionValue(
      timePressSites(
        context,
        "length.operation",
        props([{
          target: POINT,
          time: "origin",
          hold: 0.2,
          rest: 0.5,
        }], { time: "origin" }),
      ),
    );
    assert.deepEqual(timed.times, [0]);
    assert.equal(timed.seconds, 0.5);

    const startNamed = requireMotionValue(
      timePressSites(
        context,
        "length.operation",
        props([{ target: POINT, time: "start", hold: 0.2, rest: 0.4 }]),
      ),
    );
    assert.deepEqual(startNamed.times, [0]);

    const hold = readMotionFinding(
      timePressSites(
        context,
        "length.operation",
        props([{ target: POINT, time: "start", hold: "later" }]),
      ),
    );
    assert.equal(hold.kind, "parameter");
    assert.equal(hold.axis, "length.operation.contacts[0].hold");
    const rest = readMotionFinding(
      timePressSites(
        context,
        "length.operation",
        props([{ target: POINT, time: "start", hold: 0.2, rest: "later" }]),
      ),
    );
    assert.equal(rest.axis, "length.operation.contacts[0].rest");
  });

  test("refuses mixed timed and untimed contacts and invalid ranges or order", () => {
    const mixed = readMotionFinding(
      timePressSites(
        context,
        "length.operation",
        props([
          { target: POINT, time: 0.3 },
          { target: POINT },
        ]),
      ),
    );
    assert.equal(mixed.kind, "parameter");
    assert.equal(mixed.axis, "length.operation.contacts");
    assert.deepEqual(mixed.value, [0.3, null]);

    const timedAfter = readMotionFinding(
      timePressSites(
        context,
        "length.operation",
        props([{ target: POINT, time: 0.3, after: 0.1 }]),
      ),
    );
    assert.equal(timedAfter.axis, "length.operation.contacts[0].after");
    const negativeAfter = readMotionFinding(
      timePressSites(
        context,
        "length.operation",
        props([{ target: POINT, after: -0.1 }]),
      ),
    );
    assert.equal(negativeAfter.axis, "length.operation.contacts[0].after");
    const negativeHold = readMotionFinding(
      timePressSites(
        context,
        "length.operation",
        props([{ target: POINT, time: 0.3, hold: -0.1 }]),
      ),
    );
    assert.equal(negativeHold.axis, "length.operation.contacts[0].hold");
    const nonFinite = readMotionFinding(
      timePressSites(
        context,
        "length.operation",
        props([{ target: POINT, time: Number.NaN }]),
      ),
    );
    assert.equal(nonFinite.axis, "length.operation.contacts[0].time");
    const negativeTouch = readMotionFinding(
      timePressSites(
        context,
        "length.operation",
        props([{ target: POINT, time: 1, touch: -0.1 }]),
      ),
    );
    assert.equal(negativeTouch.axis, "length.operation.contacts[0].touch");
    const reversed = readMotionFinding(
      timePressSites(
        context,
        "length.operation",
        props([{ target: POINT, time: 0.3, hold: 0.2, rest: 0.4 }]),
      ),
    );
    assert.equal(reversed.axis, "length.operation.contacts[0].rest");
    const empty = readMotionFinding(
      timePressSites(context, "length.operation", props([])),
    );
    assert.equal(empty.axis, "length.operation.contacts");
  });
});
