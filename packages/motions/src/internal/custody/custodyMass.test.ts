import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanProp } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { custodyMass } from "./custodyMass";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("custodyMass", () => {
  test("prefers the prop body mass, then the caller fallback, then the 0.09 kg cup default", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const weighted: IAutoMovieMotionHumanProp = {
      subject: "kettlebell",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      points: {},
      affordances: [],
      shapes: [],
      body: { mass: 8, centerOfMass: null },
    };
    const unweighted: IAutoMovieMotionHumanProp = {
      subject: "cup",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      points: {},
      affordances: [],
      shapes: [],
    };
    const context = motionActionContext(body, {}, { props: [weighted, unweighted] });
    assert.equal(custodyMass(context, { prop: "kettlebell", fallback: 2 }), 8);
    assert.equal(custodyMass(context, { prop: "cup", fallback: 0.35 }), 0.35);
    assert.equal(custodyMass(context, { prop: "cup" }), 0.09);
  });
});
