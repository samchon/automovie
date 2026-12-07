import type { IAutoMovieAffordance, IAutoMovieMotionHumanProp } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HumanStageProp } from "./HumanStageProp";

describe("HumanStageProp", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  function pointAffordance(id: string, y: number): IAutoMovieAffordance {
    return {
      id,
      kind: "handle",
      frame: {
        translation: { x: 0, y, z: 0 },
        rotation: identity,
        scale: { x: 1, y: 1, z: 1 },
      },
      extent: null,
    };
  }

  const wand: IAutoMovieMotionHumanProp = {
    subject: "wand",
    frame: { position: { x: 0, y: 1, z: 0 }, rotation: identity },
    points: {},
    affordances: [
      pointAffordance("grip", 0),
      pointAffordance("tip", 0.45),
      pointAffordance("pommel", -0.15),
    ],
  };

  test("plans a held stage prop beat with the stroke event and custom duration", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(
      body,
      { prop: "wand", beat: "figureEight" as const, mark: "tip", duration: 1.4 },
      {
        props: [wand],
        holds: { right: "wand" },
        carried: { right: { position: { x: 0, y: 0, z: 0 }, rotation: identity } },
      },
    );

    const prepared = HumanStageProp(context);
    assert.ok(nclose(prepared.end, 1.4, 1e-9));
    const stroke = prepared.events.find((e) => e.name === "stroke");
    assert.ok(stroke !== undefined && stroke.time > 0 && stroke.time < prepared.end);
  });

  test("refuses non-positive duration or inconsistent two-handed support grips", async () => {
    const body = await humanFixtureBody("m-average");
    assert.throws(
      () =>
        HumanStageProp(
          motionActionContext(
            body,
            { prop: "wand", beat: "figureEight" as const, mark: "tip", duration: 0 },
            {
              props: [wand],
              holds: { right: "wand" },
              carried: { right: { position: { x: 0, y: 0, z: 0 }, rotation: identity } },
            },
          ),
        ),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "duration",
    );

    assert.throws(
      () =>
        HumanStageProp(
          motionActionContext(
            body,
            { prop: "wand", beat: "figureEight" as const, mark: "tip", support: "pommel" },
            {
              props: [wand],
              holds: { right: "wand" },
              carried: { right: { position: { x: 0, y: 0, z: 0 }, rotation: identity } },
            },
          ),
        ),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "support",
    );

    assert.throws(
      () =>
        HumanStageProp(
          motionActionContext(
            body,
            { prop: "wand", beat: "figureEight" as const, mark: "tip" },
            {
              props: [wand],
              holds: { right: "wand", left: "wand" },
              carried: {
                right: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
                left: { position: { x: 0, y: -0.15, z: 0 }, rotation: identity },
              },
            },
          ),
        ),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "support",
    );
  });
});
