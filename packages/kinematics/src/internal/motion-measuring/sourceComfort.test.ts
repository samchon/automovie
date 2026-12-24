import type { IAutoMovieMotionInterval, IAutoMovieRig, IAutoMovieRigComfort, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { drawRig } from "../test/drawRig";
import type { IMeasureContext } from "./IMeasureContext";
import { findComforts } from "./findComforts";
import { halveMeasure } from "./halveMeasure";
import { integrateComfort } from "./integrateComfort";
import { sourceComfort } from "./sourceComfort";

const DEGREE: number = 180 / Math.PI;
const WHOLE: IAutoMovieMotionInterval = { start: 0, end: 1 };

/** One second of hinges, each with a comfort and with a cubic angle in radians. */
function bend(hinges: readonly { readonly comfort?: IAutoMovieRigComfort; readonly cubic: readonly number[]; readonly rest?: number }[]): IMeasureContext {
  const declared: IAutoMovieRig = drawRig([-1, ...hinges.map((_, index) => index)], (link) => {
    const { comfort, rest } = hinges[link - 1]!;
    return { range: null, rest: (rest ?? 0) * DEGREE, ...(comfort && { comfort }) };
  });
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: declared }));
  const curves: readonly IAutoMovieStagedCurve[] = hinges.map(({ cubic }) => ({
    kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.from(cubic, (one) => one * DEGREE),
  }));
  const body = { id: "one", rig, fixed: false, start: null, from: 0, to: 1 };
  return {
    laid: null, pieces: [], tracks: [], schedule: { seconds: Float64Array.of(0, 1), phases: [], missed: [] },
    staging: {
      bodies: [body], moments: [], durations: [], statements: [], choices: [], cycles: [],
      staging: {
        type: "staging", id: "bend", location: { file: "bend.ts", line: 1, column: 1 }, bodies: [], statements: [],
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, gravity: { x: 0, y: -9.81, z: 0 }, clearance: null,
      },
    },
    motion: {
      type: "staged-motion", staging: "bend", digest: "", interval: WHOLE, curves, orders: [], relations: [], events: [], instants: [],
      bodies: [{
        id: "one", rig, exists: [WHOLE], placements: [], loose: [], still: new Float64Array(hinges.length),
        coordinates: Int32Array.from(hinges.keys()),
      }],
    },
  };
}

function read(context: IMeasureContext) {
  const spans = halveMeasure(sourceComfort(context, 0, null, WHOLE), WHOLE, null, 0.05, 1e-6).map(({ value }) => {
    if (value.type === "open") throw new Error(value.missing);
    return value;
  });
  const uses = findComforts(context.staging.bodies[0]!, null);
  if (typeof uses === "string") throw new Error(uses);
  return {
    first: spans[0]!.first, last: spans.at(-1)!.last,
    least: Math.min(...spans.map(({ least }) => least)), most: Math.max(...spans.map(({ most }) => most)),
    ...integrateComfort(context.motion, context.motion.bodies[0]!, uses, WHOLE),
  };
}

describe("The comfort of a pose over time", (): void => {
  const comfort: IAutoMovieRigComfort = { type: "square", below: 5, above: 2 };
  const near = (value: number, wanted: number, slack: number = 1e-12): void => assert.ok(Math.abs(value - wanted) <= slack, `${value} instead of ${wanted}`);

  test("one radian over the rest value in a second costs 2 at its end and two thirds in the mean", (): void => {
    const up = read(bend([{ comfort, cubic: [0, 1, 0, 0] }]));
    near(up.last, 2);
    near(up.comfort, 2 / 3);
    near(up.most, 2, 1e-9);
    const down = read(bend([{ comfort, cubic: [0, -1, 0, 0] }]));
    near(down.last, 5);
    near(down.comfort, 5 / 3);
  });

  test("the costs of all coordinates add up", (): void => {
    const both = read(bend([{ comfort, cubic: [0, 1, 0, 0] }, { comfort, cubic: [0, -1, 0, 0] }]));
    near(both.last, 7);
    near(both.comfort, 7 / 3);
  });

  test("each side of the rest value has its own weight", (): void => {
    const across = read(bend([{ comfort, cubic: [-1, 2, 0, 0] }]));
    near(across.first, 5);
    near(across.last, 2);
    assert.ok(across.least <= 1e-12 && across.least >= -0.05);
  });

  test("the measure of an eased way of one radian in a second is 12", (): void => {
    near(read(bend([{ comfort: { type: "square", below: 1, above: 1 }, cubic: [0, 0, 3, -2] }])).change, 12, 1e-9);
  });

  test("rows with the slope of a square cost what the square costs, also beyond the last row", (): void => {
    const rows = [-0.4, 0.1, 0.3, 0.6].map((at) => ({ at: at * DEGREE, slope: 6 * (at - 0.2) }));
    const cubic: readonly number[] = [-1.2, 2, 1, -0.5];
    const byRows = read(bend([{ comfort: { type: "rows", rows }, cubic, rest: 0.2 }]));
    const bySquare = read(bend([{ comfort: { type: "square", below: 3, above: 3 }, cubic, rest: 0.2 }]));
    for (const key of ["first", "last", "comfort", "change"] as const) near(byRows[key], bySquare[key], 1e-9);
  });

  test("a body that states none has none, and it is named", (): void => {
    const context: IMeasureContext = bend([{ cubic: [0, 1, 0, 0] }, { comfort, cubic: [0, 0, 0, 0] }]);
    const asked = sourceComfort(context, 0, [{ body: 0, coordinates: Int32Array.of(0), shares: null }], WHOLE).read(0, "right");
    assert.ok(asked.type === "open" && asked.missing.includes("j1"));
    const none = sourceComfort(bend([{ cubic: [0, 1, 0, 0] }]), 0, null, WHOLE).read(0, "right");
    assert.ok(none.type === "open" && none.missing.includes("comfort"));
  });
});
