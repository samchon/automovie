import type {
  IAutoMovieBone,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readHumanBone } from "../readHumanBone";
import { idempotent } from "./idempotent";

describe("idempotent", async () => {
  const body = await humanFixtureBody("m-average");
  const elbow: IAutoMovieBone = readHumanBone(body, "leftLowerArm")!;
  // The elbow under an override constraint; a nonnull override is borrowed
  // as it is.
  function under(constraint: IAutoMovieJointConstraint): IAutoMovieBone {
    return { ...elbow, constraint };
  }
  const free: IAutoMovieJointConstraint = {
    flexion: { min: -10, max: 140 },
    abduction: null,
    twist: { min: -80, max: 80 },
  };

  test("holds a joint with no swing cone", () => {
    assert.equal(idempotent(under(free)), true);
    assert.equal(idempotent(under({ ...free, swingDeg: null })), true);
  });

  test("refuses a swing-twist joint", () => {
    assert.equal(
      idempotent(
        under({ ...free, swingTwist: { twist: { min: -30, max: 30 } } }),
      ),
      false,
    );
  });

  test("holds a swing cone only where both axes anchor at zero", () => {
    assert.equal(idempotent(under({ ...free, swingDeg: 40 })), true);
    assert.equal(
      idempotent(
        under({ ...free, swingDeg: 40, abduction: { min: -5, max: 5 } }),
      ),
      true,
    );
    assert.equal(
      idempotent(under({ ...free, swingDeg: 40, flexion: { min: 10, max: 140 } })),
      false,
    );
    assert.equal(
      idempotent(
        under({ ...free, swingDeg: 40, abduction: { min: -20, max: -5 } }),
      ),
      false,
    );
  });
});
