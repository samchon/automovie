import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanProp } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { waterEntrySupport } from "./waterEntrySupport";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("waterEntrySupport", () => {
  test("reads ground height directly, reads level prop height, and refuses missing or tilted props", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const flatBoard: IAutoMovieMotionHumanProp = {
      subject: "board",
      frame: { position: { x: 0, y: 3.0, z: 0 }, rotation: ID },
      points: { tip: { point: { x: 0, y: 0.2, z: 1 }, normal: { x: 0, y: 1, z: 0 } } },
      affordances: [],
      shapes: [],
    };
    const tiltedBoard: IAutoMovieMotionHumanProp = {
      subject: "ramp",
      frame: {
        position: { x: 0, y: 2.0, z: 0 },
        rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(15),
      },
      points: {},
      affordances: [],
      shapes: [],
    };
    const context = motionActionContext(
      body,
      {},
      { props: [flatBoard, tiltedBoard] },
    );

    assert.equal(waterEntrySupport(context, { kind: "ground" }), 0);
    assert.equal(waterEntrySupport(context, { kind: "ground", height: 1.25 }), 1.25);
    assert.ok(nclose(waterEntrySupport(context, { kind: "prop", subject: "board" }), 3.0, 1e-12));
    assert.ok(
      nclose(
        waterEntrySupport(context, { kind: "prop", subject: "board", point: "tip" }),
        3.2,
        1e-12,
      ),
    );

    assert.throws(
      () => waterEntrySupport(context, { kind: "prop", subject: "missing" }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === "support",
    );

    assert.throws(
      () => waterEntrySupport(context, { kind: "prop", subject: "ramp" }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "support",
    );
  });
});
