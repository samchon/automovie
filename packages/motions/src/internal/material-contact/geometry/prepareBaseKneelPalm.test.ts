import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { admitBasePhaseSupport } from "../../phase-clock/admitBasePhaseSupport";
import { prepareBaseKneelPalm } from "./prepareBaseKneelPalm";

describe("prepareBaseKneelPalm", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  function matProp(y: number): IAutoMovieMotionHumanProp {
    return {
      subject: "mat",
      fixed: true,
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
      affordances: [
        {
          id: "pad",
          kind: "surface",
          width: 0.4,
          depth: 0.4,
          frame: { translation: { x: -0.2, y, z: 0.35 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
          extent: null,
        },
      ],
    };
  }

  test("refuses out-of-order palm arrival, single-knee kneel, occupied hands, and elevated non-flush pads", async () => {
    const body = await humanFixtureBody("m-average");
    const baseCtx = motionActionContext(body, {}, { props: [matProp(0)] });
    const ctx = {
      ...baseCtx,
      prop: (name: string) => ({ ...baseCtx.prop(name), restsThrough: () => true }),
    };
    const phases = AutoMovieMotionHumanPhases.sequence(ctx, {
      phases: [
        { name: "lead", length: 1.0, fixed: true, event: false },
        { name: "settled", length: 0.5, fixed: true },
        { name: "palm", length: 0.5, fixed: true },
      ],
    });
    const supports = admitBasePhaseSupport(ctx, phases.end);
    const props = {
      phases,
      knees: "both" as const,
      times: { contact: "lead" as const, settled: "settled" as const },
    };
    const pad = {
      side: "right" as const,
      prop: "mat",
      site: "pad",
      arrival: "palm" as const,
    };

    assert.throws(
      () =>
        prepareBaseKneelPalm(
          ctx,
          props,
          { ...pad, arrival: "settled" },
          1.0,
          supports,
        ),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "palm.arrival",
    );

    assert.throws(
      () =>
        prepareBaseKneelPalm(
          ctx,
          { ...props, knees: "one" },
          pad,
          1.0,
          supports,
        ),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "hands",
    );

    const raisedBase = motionActionContext(body, {}, { props: [matProp(0.2)] });
    const raisedCtx = {
      ...raisedBase,
      prop: (name: string) => ({ ...raisedBase.prop(name), restsThrough: () => true }),
    };
    assert.throws(
      () => prepareBaseKneelPalm(raisedCtx, props, pad, 1.0, supports),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "palm.site",
    );
  });
});
