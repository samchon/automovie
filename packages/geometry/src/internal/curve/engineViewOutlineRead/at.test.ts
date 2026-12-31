import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readGeometryRefusal } from "../../test/engine/geometry/readGeometryRefusal";
import { create } from "../engineViewOutline/create";
import { at } from "./at";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";

const line: IAutoMovieViewOutline.IOutline = {
  knots: [],
  domain: [0, 2],
  ends: {},
  parameter: undefined,
  spline: { xs: [0, 2], ys: [0, 2], curvatures: [0, 0] },
};
const root: IAutoMovieViewOutline.IOutline = {
  knots: [],
  domain: [1, 4],
  ends: {},
  parameter: { type: "root", pole: 0, end: "bottom" },
  spline: { xs: [1, 2], ys: [1, 2], curvatures: [0, 0] },
};

describe("at", () => {
  test("shares the angle span and derivative terms with the overflow check", () => {
    let reads: number = 0;
    const angle: IAutoMovieViewOutline.IOutline = {
      ...line,
      parameter: {
        type: "angle",
        get bottom(): number { ++reads; return 0; },
        top: 2,
      },
    };
    const result = at(angle, 1);
    assert.ok(result.success);
    assert.deepEqual(result.value.stationJet, [1, 0]);
    // The domain and the coordinate share the span and the lower gap. The
    // derivative and its overflow test share one more lower gap.
    assert.ok(reads > 0 && reads <= 3, `${reads} reads`);
  });

  test("reads an interior station with its parameter and station jets", () => {
    assert.deepEqual(at(line, 1), {
      success: true,
      value: {
        station: 1,
        parameter: 1,
        value: 1,
        parameterJet: [1, 0],
        stationJet: [1, 0],
        stationJetStatus: "regular",
        location: "interior",
      },
    });
  });

  test("chains the root map: y = sqrt(s) has y' = 1 / (2 sqrt s), y'' = -1 / (4 s^1.5)", () => {
    const reading = at(root, 2.25);
    assert.ok(reading.success);
    assert.equal(reading.value.value, 1.5);
    assert.deepEqual(reading.value.parameterJet, [1, 0]);
    assert.ok(Math.abs(reading.value.stationJet![0] - 1 / 3) < 1e-15);
    assert.ok(Math.abs(reading.value.stationJet![1] + 1 / 13.5) < 1e-15);
  });

  test("names endpoints and extensions", () => {
    const end = at(line, 2);
    assert.ok(end.success && end.value.location === "endpoint");
    const beyond = at(line, 3);
    assert.ok(beyond.success && beyond.value.location === "extension");
    assert.equal(beyond.success && beyond.value.value, 3);
  });

  test("reads a pole as zero with a singular station jet", () => {
    const pole = at({ ...root, ends: { bottom: 0 } }, 0);
    assert.ok(pole.success);
    assert.equal(pole.value.value, 0);
    assert.equal(pole.value.stationJet, null);
    assert.equal(pole.value.stationJetStatus, "singular-pole");
    assert.equal(pole.value.location, "pole");
  });

  test("reports a singular parameter endpoint that is not a pole", () => {
    const reading = at(root, 0);
    assert.ok(reading.success);
    assert.equal(reading.value.stationJetStatus, "singular-parameter");
    assert.equal(reading.value.location, "parameter-endpoint");
  });

  test("refuses a station outside the parameter domain", () => {
    assert.equal(readGeometryRefusal(at(root, -1)), "station -1 lies past the bottom root pole 0");
  });

  test("reads a created natural line at its middle and along its tangent extension", () => {
    const line = create({ knots: [{ site: "first", station: 0, value: 2 }, { site: "last", station: 2, value: 6 }] });
    assert.ok(line.success);
    const middle = at(line.value, 1);
    assert.ok(middle.success && middle.value.value === 4 && middle.value.stationJet?.[0] === 2);
    const extension = at(line.value, 3);
    assert.ok(extension.success && extension.value.value === 8);
  });

  test("reads a pole knot within tolerance as exactly zero", () => {
    const pole = create(
      { knots: [0, 1, 2].map((i: number) => ({ site: `source.${i}`, station: i, value: [5, 10, -3.552713678800501e-15][i]! })) },
      { top: 2 },
    );
    assert.ok(pole.success);
    const reading = at(pole.value, 2);
    assert.ok(reading.success && Object.is(reading.value.value, 0));
  });

  test("snaps a station within tolerance of an angle end onto it and refuses one beyond", () => {
    const angle = create({
      knots: [0, 1, 2].map((i: number) => ({ site: `source.${i}`, station: 2 * i, value: [10, 11, 10][i]! })),
      parameter: { type: "angle", bottom: 0, top: 4 },
    });
    assert.ok(angle.success);
    const end = at(angle.value, 4);
    const near = at(angle.value, 4.004);
    assert.ok(end.success && near.success);
    assert.deepStrictEqual([near.value.value, near.value.parameter], [end.value.value, end.value.parameter]);
    assert.equal(readGeometryRefusal(at(angle.value, 4.1)), "station 4.1 lies outside the angle parameter [0, 4]");
  });
});
