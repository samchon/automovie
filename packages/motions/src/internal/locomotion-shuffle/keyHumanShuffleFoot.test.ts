import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

import type { IHumanShuffle } from "./IHumanShuffle";
import { keyHumanShuffleFoot } from "./keyHumanShuffleFoot";
import { prepareStepHumanShuffle } from "./prepareStepHumanShuffle";
import { requireMotionValue } from "../test/motions/requireMotionValue";

describe("keyHumanShuffleFoot", () => {
  test("keys strictly increasing timestamps across abutting step windows and hits exact landing ankles", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const shuffle: IHumanShuffle = {
      entry: { left: ctx.entry.feet.left, right: ctx.entry.feet.right },
      yaw: 0,
      count: 2,
      travel: { x: 0.2, y: 0, z: 0 },
      turn: 0,
      swap: false,
      bearing: false,
      first: "left",
      drag: false,
      clearance: 0.03,
      lift: 0,
      land: 0.4,
      span: 0.4,
      end: 1.0,
    };
    const step = prepareStepHumanShuffle(body, shuffle);
    const f1 = step(shuffle.entry, 0);
    const f2 = step(f1, 1);

    const keys: NonNullable<ReturnType<typeof keyHumanShuffleFoot>["value"]> = requireMotionValue(keyHumanShuffleFoot(
      body,
      shuffle,
      [shuffle.entry, f1, f2],
      "left",
      [
        { start: 0, end: 0.4 },
        { start: 0.4, end: 0.8 },
      ],
    ));

    for (let i = 1; i < keys.length; ++i) {
      assert.ok(keys[i]!.time > keys[i - 1]!.time);
    }
    assert.ok(vclose(keys[0]!.ankle, shuffle.entry.left.ankle, 1e-9));
    assert.ok(vclose(keys.at(-1)!.ankle, f2.left.ankle, 1e-9));
  });
});
