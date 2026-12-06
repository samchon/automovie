import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareMeasureHumanFloor } from "./prepareMeasureHumanFloor";

describe("prepareMeasureHumanFloor", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entered: IAutoMovieMotionHumanEntryState["feet"] =
    motionActionContext(body, {}).entry.feet;
  /** The entered feet with each ankle raised to a height, metres. */
  const at = (
    left: number,
    right: number,
  ): IAutoMovieMotionHumanEntryState["feet"] => ({
    left: { ...entered.left, ankle: { ...entered.left.ankle, y: left } },
    right: { ...entered.right, ankle: { ...entered.right.ankle, y: right } },
  });

  test("puts the floor of a standing entry under both soles", (): void => {
    const floor: number = prepareMeasureHumanFloor(body)(entered);
    assert.ok(Math.abs(floor) < 1e-9, `floor ${floor}`);
  });

  test("reads the floor under the lower ankle, an ankle height below it", (): void => {
    const read = prepareMeasureHumanFloor({
      measure: { ...body.measure, ankleHeight: 0.0625 },
    });
    assert.equal(read(at(0.5, 0.25)), 0.1875);
    assert.equal(read(at(0.25, 0.5)), 0.1875);
    assert.equal(read(at(-0.125, -0.125)), -0.1875);
  });

  test("moves the floor with the lower ankle only", (): void => {
    const read = prepareMeasureHumanFloor(body);
    const base: number = read(at(0.1, 0.4));
    assert.equal(read(at(0.1, 0.9)), base);
    assert.ok(Math.abs(read(at(0.3, 0.9)) - base - 0.2) < 1e-12);
  });
});
