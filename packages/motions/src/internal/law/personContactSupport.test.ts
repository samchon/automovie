import type {
  IAutoMovieMotionHumanContactWindowPersonBone,
  IAutoMovieMotionHumanContactWindowPersonSupport,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { personContactSupport } from "./personContactSupport";

describe("personContactSupport", () => {
  test("tags an untyped support by the destination it names", () => {
    const bone: IAutoMovieMotionHumanContactWindowPersonSupport = {
      kind: "person",
      subject: "partner",
      bone: "rightHand",
    };
    const region: IAutoMovieMotionHumanContactWindowPersonSupport = {
      kind: "person",
      subject: "partner",
      region: "sternum",
    };
    assert.deepEqual(personContactSupport(bone), {
      kind: "person",
      subject: "partner",
      bone: "rightHand",
      type: "bone",
    });
    assert.deepEqual(personContactSupport(region), {
      kind: "person",
      subject: "partner",
      region: "sternum",
      type: "region",
    });
  });

  test("returns a typed support itself", () => {
    const typed: IAutoMovieMotionHumanContactWindowPersonBone = {
      kind: "person",
      subject: "partner",
      bone: "head",
      type: "bone",
    };
    assert.equal(personContactSupport(typed), typed);
  });
});
