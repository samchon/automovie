import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { testAffordance } from "../../../../../../test/src/support/motions/testAffordance";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { chestPassSphere } from "./chestPassSphere";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("chestPassSphere", () => {
  test("admits a drag-free sphere with a centred grip affordance and refuses dragged or non-ball props", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const sphere: IAutoMoviePhysicalShapeSphere = {
      id: "ball",
      kind: "sphere",
      material: "rubber",
      radius: 0.12,
      transform: { position: { x: 0, y: 0.12, z: 0 }, rotation: ID },
    };
    const goodBall: IAutoMovieMotionHumanProp = {
      subject: "basketball",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      points: {},
      affordances: [
        testAffordance("grip", "handle", { x: 0, y: 0.12, z: 0 }, ID, {
          aperture: 0.24,
        }),
      ],
      shapes: [sphere],
    };
    const draggedBall: IAutoMovieMotionHumanProp = {
      ...goodBall,
      subject: "balloon",
      body: {
        mass: 0.05,
        centerOfMass: null,
        drag: { coefficient: 0.5, area: 0.045 },
      },
    };
    const context = motionActionContext(
      body,
      {},
      {
        props: [goodBall, draggedBall],
        holds: { right: "basketball" },
      },
    );

    assert.equal(chestPassSphere(context, "basketball"), sphere);
    assert.throws(
      () => chestPassSphere(context, "balloon"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === "prop" &&
        error.value === "balloon",
    );
  });
});
