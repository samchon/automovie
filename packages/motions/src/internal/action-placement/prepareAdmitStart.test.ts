import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAdmitStart } from "./prepareAdmitStart";

describe("prepareAdmitStart", () => {
  // The refusal reads only the previous segment's name and entry.
  const previous = { name: "walk", entryTime: 2 } as IAutoMovieMotionHumanSegment;
  const refused = (reason: string, minimum: number) => (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "cut" &&
    error.axis === "sync" &&
    error.reason === reason &&
    JSON.stringify(error.feasible) === JSON.stringify({ kind: "range", minimum, maximum: null, unit: "s" });

  test("admits a start at or after the floor, within a nanosecond", () => {
    const admit = prepareAdmitStart("sit", previous, 2);
    admit(2);
    admit(3);
    admit(2 - 1e-10);
  });

  test("refuses a start before the previous action begins", () => {
    assert.throws(
      () => prepareAdmitStart("sit", previous, 2)(1.5),
      refused("sit would start at 1.50 s, before walk begins at 2.00 s", 2),
    );
  });

  test("refuses a start before the film, with a floor of no less than zero", () => {
    assert.throws(
      () => prepareAdmitStart("sit", previous, -1)(-2),
      refused("sit would start at -2.00 s, before the film begins", 0),
    );
    assert.throws(
      () => prepareAdmitStart("sit", undefined, 1)(0.5),
      refused("sit would start at 0.50 s, before the film begins", 1),
    );
  });
});
