import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartCustodyCarry,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareCoinDisplay } from "./prepareCoinDisplay";

type Instant = "opening" | "emptyHandShown" | "displayEnded" | "start" | "end";

const COIN: IAutoMovieMotionHumanProp = {
  subject: "coin",
  frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() },
  points: {},
};

describe("prepareCoinDisplay", () => {
  test("prepares the custody before the entered base", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entered: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
      props: [COIN],
      holds: { left: COIN.subject },
    });
    const phases: IAutoMovieMotionHumanPhases<Instant> = requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(entered, {
      phases: [
        { name: "opening", length: 0.25, fixed: true, event: false },
        { name: "emptyHandShown", length: 0.5, fixed: true },
        { name: "displayEnded", length: 0.25, fixed: true },
      ],
    }));
    // The entered base reads the carrier first; the custody reads its operand first.
    const order: string[] = [];
    const context: IAutoMovieMotionHumanActionContext = new Proxy(entered, {
      get(target, key, receiver): unknown {
        if (key === "carrier") order.push("base");
        return Reflect.get(target, key, receiver);
      },
    });
    prepareCoinDisplay(context, {
      clocks: [phases],
      operands: [
        {
          type: "custodyCarry",
          get props(): IAutoMovieMotionHumanPartCustodyCarry<Instant>["props"] {
            order.push("custody");
            return { prop: COIN.subject, sides: ["left"], start: "start", end: "end" };
          },
        },
        {
          type: "handSequence",
          props: { side: "right", keys: [{ time: "emptyHandShown", digits: [], stop: true }], back: "end" },
        },
      ],
    });
    assert.equal(order[0], "custody");
    assert.ok(order.includes("base"));
  });
});
