import type { IAutoMovieMotionHumanEntryState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shownKind } from "./shownKind";

describe("shownKind", () => {
  function support(
    part: IAutoMovieMotionHumanEntryState.ISupport["part"],
    kind: IAutoMovieMotionHumanEntryState.ISupport["kind"],
  ): IAutoMovieMotionHumanEntryState.ISupport {
    return { part, kind, support: { kind: "ground" } };
  }

  test("reads a body on no support or on its feet as standing", () => {
    assert.equal(shownKind([]), "standing");
    assert.equal(
      shownKind([support("leftFoot", "plant"), support("rightFoot", "bear")]),
      "standing",
    );
  });

  test("reads a shank bearing weight as kneeling", () => {
    assert.equal(
      shownKind([support("leftLowerLeg", "bear"), support("rightFoot", "plant")]),
      "kneeling",
    );
    assert.equal(shownKind([support("rightLowerLeg", "bear")]), "kneeling");
    // A shank that only plants does not kneel.
    assert.equal(shownKind([support("leftLowerLeg", "plant")]), "standing");
  });

  test("reads lying over kneeling and seated over both", () => {
    assert.equal(
      shownKind([support("leftLowerLeg", "bear"), support("back", "lie")]),
      "lying",
    );
    assert.equal(
      shownKind([
        support("back", "lie"),
        support("leftLowerLeg", "bear"),
        support("seat", "seat"),
      ]),
      "seated",
    );
  });
});
