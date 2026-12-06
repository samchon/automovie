import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { preparedCurve } from "../../../../../test/src/support/motions/preparedCurve";
import { preparedMotion } from "../../../../../test/src/support/motions/preparedMotion";
import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHeld } from "./IHeld";
import { prepareHeldAt } from "./prepareHeldAt";

describe("prepareHeldAt", () => {
  test("reads the limb goal held beneath on the requested arm inside its half-open window and refuses outside the window or on an unheld side", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const beneathPart: IAutoMovieMotionHumanPreparedPart = preparedMotion.part({
      tracks: [
        {
          type: "limb",
          limb: "rightArm",
          start: 0.2,
          end: 0.8,
          position: preparedCurve.line(1, [0.2, 1.1, 0.35], [0.2, 1.2, 0.35]),
          rotation: preparedCurve.yaw(1, 0),
          swivel: preparedCurve.held(0),
          twist: preparedCurve.held(0),
        },
      ],
    });
    const base: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const context: IAutoMovieMotionHumanActionContext = {
      ...base,
      beneath: [beneathPart],
    };

    const readRight: (t: number) => IHeld = prepareHeldAt(context, "right", 1);
    const held: IHeld = readRight(0.5);
    assert.equal(held.side, "right");
    assert.equal(held.beneath.limb, "rightArm");
    const sampled = held.beneath.goal(0.5);
    assert.ok(vclose(sampled.point, { x: 0.2, y: 1.15, z: 0.35 }, 1e-12));
    assert.ok(vclose(sampled.world, { x: 0.2, y: 1.15, z: 0.35 }, 1e-12));
    assert.ok(qclose(sampled.rotation, { x: 0, y: 0, z: 0, w: 1 }, 1e-12));

    assert.throws(
      (): IHeld => readRight(0.8),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "parameter" &&
        err.axis === "sides[1]" &&
        err.value === "right",
    );

    const readLeft: (t: number) => IHeld = prepareHeldAt(context, "left", 0);
    assert.throws(
      (): IHeld => readLeft(0.5),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "parameter" &&
        err.axis === "sides[0]" &&
        err.value === "left",
    );
  });
});
