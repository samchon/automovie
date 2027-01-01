import type { IAutoMovieResolvedFrame, IAutoMovieResolvedPieces, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { relateBodies } from "../test/relateBodies";
import { fitContactWay } from "./fitContactWay";
import { prepareContactTransport } from "./prepareContactTransport";
import { takeRelationSide } from "./takeRelationSide";

const ZERO = { x: 0, y: 0, z: 0 };
const SPAN = { start: 0, end: 1 };

const BLOCK: IAutoMovieRig = {
  type: "rig", id: "block",
  links: [{ id: "block", mass: { mass: 3, centre: ZERO, moments: { x: 1, y: 1, z: 1 }, products: ZERO }, solids: [] }],
};

/** The block goes along X at 2 m/s and does not turn. */
const PIECES: IAutoMovieResolvedPieces = {
  body: 0, interval: SPAN, holder: -1, coordinates: [], still: new Float64Array(),
  place: { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: Float64Array.of(1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
  attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
};

const LINKED: IAutoMovieResolvedFrame = { type: "fixed", body: 0, link: 0, site: -1, transform: { position: ZERO, rotation: { ...ZERO, w: 1 } } };

/** The centre of mass of the block, which a rule finds and no link carries. */
const MASS: IAutoMovieResolvedFrame = {
  type: "derived", rule: { type: "mass", bodies: ["block"] }, of: [], bodies: Int32Array.of(0), statements: new Int32Array(), moment: -1,
};

test("a copied contact keeps its frame law without retaining the surface readers", (): void => {
  const { staging, schedule } = relateBodies({ bodies: [{ rig: BLOCK }], relations: [], end: SPAN.end });
  const unused = (): never => assert.fail("A fixed frame reads no solids.");
  const bodies = staging.bodies.map((body) => ({ ...body, gaps: unused, lines: unused }));
  const motion = acceptStaged(fitContactWay(
    "test", { staging: { ...staging, bodies }, schedule, pieces: [PIECES], phase: 0 },
    SPAN, 0, acceptStaged(takeRelationSide(staging, LINKED)),
  ));
  assert.ok(motion?.transport?.prepared);
  const copy = structuredClone(motion.transport);
  assert.equal(copy.prepared, undefined);
  assert.deepEqual(copy.staging.bodies, staging.bodies);
  const read = prepareContactTransport(copy, SPAN);
  for (const second of [1, 0, 0.375])
    for (const side of ["left", "right"] as const) {
      const sample = read(second, side);
      assert.deepEqual(sample, motion.transport.prepared(second, side));
      if ((second === 0 && side === "left") || (second === 1 && side === "right")) {
        assert.equal(sample, null);
        continue;
      }
      assert.ok(sample);
      assert.equal(sample.at.position.x, 2 * second);
      assert.equal(sample.linear.x, 2);
    }
  assert.equal(bodies[0]!.gaps, unused);
});

test("an unsafe contact cubic keeps a normalizable chord and reports the unresolved turn", () => {
  const { staging, schedule } = relateBodies({ bodies: [{ rig: BLOCK }], relations: [], end: 1 });
  // x + w = 1 + 8t(1 - t), so the original quaternion never vanishes.
  // Normalization removes the radial rates at both ends. The remaining
  // x'(0) = -4 and w'(1) = 4 make both Hermite components zero at 1/2.
  const attitude = {
    ...PIECES.attitude!,
    coefficients: Float64Array.of(0, -4, 23, -18, 0, 0, 0, 0, 0, 0, 0, 0, 1, 12, -31, 18),
  };
  const fitted = fitContactWay("test", {
    staging, schedule, phase: 0, pieces: [{ ...PIECES, attitude }],
    tolerance: { ...staging.staging.tolerance, time: 1 },
  }, SPAN, 0, acceptStaged(takeRelationSide(staging, LINKED)));
  const motion = acceptStaged(fitted);
  assert.ok(motion?.attitude);
  assert.deepEqual(Array.from(motion.attitude.times), [0, 1]);
  assert.deepEqual(evaluateStagedCurve(motion.attitude, 0.25), [0.25, 0, 0, 0.75]);
  assert.deepEqual(evaluateStagedCurve(motion.attitude, 0.5), [0.5, 0, 0, 0.5]);
  assert.deepEqual(fitted.warnings?.map(({ kind, value }) => [kind, value]), [["undecided", 0.5]]);
});

test("a fitted contact keeps both velocities at a reversal and follows an edited second piece", () => {
  const { staging, schedule } = relateBodies({ bodies: [{ rig: BLOCK }], relations: [], end: 1 });
  const target = acceptStaged(takeRelationSide(staging, LINKED));
  for (const rate of [-2, 4, -2]) {
    const place = {
      ...PIECES.place!, times: Float64Array.of(0, 0.5, 1),
      coefficients: Float64Array.of(...PIECES.place!.coefficients, 2, rate, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    };
    const motion = acceptStaged(fitContactWay(
      "test", { staging, schedule, pieces: [{ ...PIECES, place }], phase: 0 }, SPAN, 0, target,
    ));
    assert.ok(motion?.transport?.prepared);
    assert.equal(evaluateStagedCurve(motion.place, 0.25, 1)[0], 2);
    assert.equal(evaluateStagedCurve(motion.place, 0.5, 1)[0], rate);
    assert.equal(evaluateStagedCurve(motion.place, 0.75)[0], 1 + rate / 4);
    const read = motion.transport.prepared;
    assert.equal(read(0.5, "left")!.linear.x, 2);
    assert.equal(read(0.5, "right")!.linear.x, rate);
    assert.equal(read(0.75, "right")!.at.position.x, 1 + rate / 4);
    assert.equal(read(0.25, "left")!.at.position.x, 0.5);
  }
});

test.each([["a link", LINKED, []], ["a rule", MASS, ["undecided"]]] as const)(
  "the way of a frame that %s places is one straight piece, and only one without a bound is told as undecided",
  (_, frame, told) => {
    const { staging, schedule } = relateBodies({ bodies: [{ rig: BLOCK }], relations: [], end: SPAN.end });
    const fitted = fitContactWay(
      "test", { staging, schedule, pieces: [PIECES], phase: 0, carriers: () => [] }, SPAN, 0,
      acceptStaged(takeRelationSide(staging, frame)),
    );
    const { times, coefficients } = acceptStaged(fitted)!.place!;
    // Both ways are the same straight line, so the readings agree with the fit in either case.
    assert.deepEqual(Array.from(times), [0, 1]);
    for (const [index, expected] of [0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].entries())
      assert.ok(Math.abs(coefficients[index]! - expected) < 1e-12, `${index}: ${coefficients[index]}`);
    assert.deepEqual((fitted.warnings ?? []).map(({ kind }) => kind), told);
  },
);
