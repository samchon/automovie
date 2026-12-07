import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { AutoMovieMotionHumanCarrying } from "../../carrying/AutoMovieMotionHumanCarrying";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { carryingCarry } from "./carryingCarry";

const PARAMS: AutoMovieMotionHumanCarrying.IParams = {
  type: "box",
  prop: "crate",
  leftSite: "leftHandle",
  rightSite: "rightHandle",
  to: { x: 0, y: 0, z: 1.5 },
  arrival: {
    position: { x: 0, y: 0.95, z: 1.85 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

describe("carryingCarry", () => {
  test("refuses non-standing entries and undeclared or unheld rigid props", async () => {
    const body = await humanFixtureBody("m-average");

    assert.throws(
      () =>
        carryingCarry(
          motionActionContext<AutoMovieMotionHumanCarrying.IParams>(body, PARAMS, {
            base: { kind: "seated" },
          }),
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.kind === "base",
    );

    assert.throws(
      () =>
        carryingCarry(
          motionActionContext<AutoMovieMotionHumanCarrying.IParams>(
            body,
            PARAMS,
            {
              props: [
                {
                  subject: "crate",
                  frame: {
                    position: { x: 0, y: 0.95, z: 0.35 },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                  points: {},
                  affordances: [],
                },
              ],
            },
          ),
        ),
      AutoMovieMotionHumanRefusal,
    );
  });
});
