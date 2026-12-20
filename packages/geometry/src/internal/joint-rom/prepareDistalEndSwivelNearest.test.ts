import type { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { NEAREST_SWIVEL_APART } from "./NEAREST_SWIVEL_APART";
import { prepareDistalEndSwivelNearest } from "./prepareDistalEndSwivelNearest";

type IDistalTwistSwivelRange = AutoMovieGeometryKinematicsOperations.IDistalTwistSwivelRange;

const ARCS: IAutoMovieSwivelArcs.IArc[] = [{ from: 100, to: 140 }];

// A twist range that admits swivels within 30 degrees of 0, wrapped.
function within(degrees: number): IDistalTwistSwivelRange {
  return {
    breaks: [degrees, 360 - degrees],
    admits: (swivel: number): boolean => {
      const at: number = swivel - 360 * Math.floor(swivel / 360);
      return at <= degrees || at >= 360 - degrees;
    },
    miss: () => () => 0,
  };
}

describe("prepareDistalEndSwivelNearest", () => {
  test("moves a refused swivel to the nearer arc end without a twist range", () => {
    const nearest = prepareDistalEndSwivelNearest(ARCS, null);
    assert.equal(nearest(110), 100);
    assert.equal(nearest(135), 140);
    assert.equal(nearest(50), 50);
  });

  test("has no swivel when every swivel is refused", () => {
    assert.equal(prepareDistalEndSwivelNearest("all", within(30))(10), null);
  });

  test("keeps a swivel admitted by both the arcs and the twist range", () => {
    assert.equal(prepareDistalEndSwivelNearest(ARCS, within(30))(20), 20);
  });

  test("moves a swivel the twist range refuses to the nearest admitted break", () => {
    assert.equal(prepareDistalEndSwivelNearest(ARCS, within(30))(50), 30 - NEAREST_SWIVEL_APART);
    assert.equal(prepareDistalEndSwivelNearest(ARCS, within(30))(300), 330 + NEAREST_SWIVEL_APART);
  });

  test("falls back to the arc end when no candidate is admitted", () => {
    const none: IDistalTwistSwivelRange = { breaks: [], admits: () => false, miss: () => () => 0 };
    assert.equal(prepareDistalEndSwivelNearest(ARCS, none)(110), 100);
  });
});
