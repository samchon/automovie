import type { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { prepareDistalEndSwivelAdmitted } from "./prepareDistalEndSwivelAdmitted";

type IDistalTwistSwivelRange = AutoMovieGeometryKinematicsOperations.IDistalTwistSwivelRange;

const ARCS: IAutoMovieSwivelArcs.IArc[] = [
  { from: 30, to: 150 },
  { from: 210, to: 330 },
];

describe("prepareDistalEndSwivelAdmitted", () => {
  test("returns the admitted arc around an admitted swivel", () => {
    assert.deepEqual(prepareDistalEndSwivelAdmitted(ARCS, null)(0), { from: -30, to: 30 });
    assert.deepEqual(prepareDistalEndSwivelAdmitted(ARCS, null)(180), { from: 150, to: 210 });
  });

  test("reaches a refused swivel's nearest admitted arc within the resolution", () => {
    // 40 lies 10 degrees inside the refusal that starts at 30.
    assert.equal(prepareDistalEndSwivelAdmitted(ARCS, null)(40), null);
    assert.equal(prepareDistalEndSwivelAdmitted(ARCS, null, 5)(40), null);
    assert.deepEqual(prepareDistalEndSwivelAdmitted(ARCS, null, 15)(40), { from: -30, to: 40 });
  });

  test("bounds the arc by the twist range's breaks", () => {
    const range: IDistalTwistSwivelRange = {
      breaks: [350, 10],
      admits: (swivel: number): boolean => {
        const turned: number = swivel - 360 * Math.floor(swivel / 360);
        return turned <= 10 || turned >= 350;
      },
      miss: () => (): number => 0,
    };
    assert.deepEqual(prepareDistalEndSwivelAdmitted([], range)(0), { from: -10, to: 10 });
  });

  test("caps an unbroken side at a half turn", () => {
    assert.deepEqual(prepareDistalEndSwivelAdmitted([{ from: 30, to: 150 }], null)(0), { from: -180, to: 30 });
  });

  test("admits nothing when every swivel is refused", () => {
    assert.equal(prepareDistalEndSwivelAdmitted("all", null, 360)(0), null);
  });
});
