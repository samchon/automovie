import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_BODY_FIT_PRICE } from "./HUMAN_BODY_FIT_PRICE";
import type { IHumanBodyFitMeritProps } from "./IHumanBodyFitMeritProps";
import type { IHumanFitBalanceRider } from "./balance/IHumanFitBalanceRider";
import { prepareHumanBodyFitMerit } from "./prepareHumanBodyFitMerit";

describe("prepareHumanBodyFitMerit", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { leftUpperArm: [0, 25, 0], rightUpperArm: [0, 25, 0] },
    limbs: {},
  };
  const left: RegExp = /^left(Foot|Toes)$/;
  const right: RegExp = /^right(Foot|Toes)$/;
  const key: Float64Array = new Float64Array();
  const input: IHumanBodyFitMeritProps = {
    body,
    posture,
    variables: [],
    targets: [],
    angles: [],
    bearing: [left, right],
    pairs: [],
    key,
    price: HUMAN_BODY_FIT_PRICE,
  };
  const balance = (props: IHumanBodyFitMeritProps) => prepareHumanBodyFitMerit(props).evaluate(key).r.balance;

  test("reads no balance when none is asked", () => {
    assert.equal(balance(input), undefined);
  });

  test("balances on the whole base of the feet, with no named riders, in feet mode", () => {
    const feet = balance({ ...input, balance: { type: "feet" } });
    assert.notEqual(feet, undefined);
    assert.equal(feet!.riders, undefined);
  });

  test("balances on only the named support's bearing parts", () => {
    const riders: readonly IHumanFitBalanceRider[] | undefined = balance({
      ...input,
      balance: { type: "parts", parts: [left] },
    })?.riders;
    assert.ok(riders !== undefined && riders.length > 0);
    for (const rider of riders) assert.match(rider.bone, left);
  });
});
