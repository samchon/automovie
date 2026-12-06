import { humanFixtureBody } from "../../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanCarriedCouplingSeatReach } from "../../seat/prepareHumanCarriedCouplingSeatReach";
import { seatedOn } from "./seatedOn";

describe("seatedOn", async () => {
  const bearer = await humanFixtureBody("m-average");

  test("seats nothing when no seat is named", () => {
    assert.deepEqual(seatedOn(bearer, [], 90), []);
  });

  test("places each seat at its own hand's reach for the elbow", () => {
    const reach = prepareHumanCarriedCouplingSeatReach(bearer);
    const seats = [
      { hand: "left", at: "thighFrontLeft" },
      { hand: "right", at: "upperBack" },
    ] as const;
    assert.deepEqual(seatedOn(bearer, seats, 75), [
      { hand: "left", at: "thighFrontLeft", point: reach.left(75) },
      { hand: "right", at: "upperBack", point: reach.right(75) },
    ]);
  });
});
