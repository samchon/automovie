import type { IAutoMovieResolvedPart, IAutoMovieResolvedSpan, IAutoMovieStagingOutcome } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IMovement } from "../leg-solving/IMovement";
import { playSteps } from "../leg-solving/playSteps";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { mendableSpans } from "./mendableSpans";

type Violation = AutoMovieKinematicsBaseChecking.IViolation;
type Target = Pick<IPosedTarget, "second" | "knot">;

const TOLERANCE = { distance: 0.01, angle: 1 };
const SPAN: IAutoMovieResolvedSpan = {
  interval: { start: 0, end: 4 }, violated: { start: 1, end: 3 }, worst: 2, seconds: Float64Array.of(2),
  statements: Int32Array.of(7), violations: Int32Array.of(0),
  unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
};

/** A miss of statement 7 by some metres at a second. */
const missed = (value: number, worst: number = 2): Violation => ({
  of: { type: "statement", statement: { path: ["statements", "reach"], passes: [] } },
  statement: 7, bodies: Int32Array.of(0), interval: { start: 1, end: 3 }, worst, remains: { value, unit: "m" },
});

const nearest = (value: number): IAutoMovieStagingOutcome => ({ type: "nearest", remains: { value, unit: "m" }, against: [] });

/** A pose at a second with what it answers to statement 7. */
const posed = (
  second: number,
  outcomes: readonly IAutoMovieStagingOutcome[],
  coordinates: readonly number[] = [0, 1],
): Target => ({
  second,
  knot: {
    second, pose: { bodies: [] },
    asked: [{ statements: Int32Array.of(7), unknowns: [{ body: 0, root: false, coordinates: Int32Array.from(coordinates) }] } as unknown as IAutoMovieResolvedPart],
    parts: [{
      pose: { bodies: [] }, limits: [], rounds: 3, stopped: "settled", eased: true,
      answers: outcomes.map((outcome) => ({ statement: 7, pair: -1, part: null, outcome })),
    }],
  },
});

/** Whether a miss still opens the span. */
const opens = (
  miss: Violation,
  targets: readonly Target[],
  masses: IMovement["masses"] = [],
): boolean => mendableSpans([SPAN], [miss], { masses }, targets, TOLERANCE).length > 0;

describe("mendableSpans", (): void => {
  test("a miss that a pose has left as it is opens nothing, and one that the movement adds does", (): void => {
    const left = [posed(2, [nearest(0.5)])];
    assert.equal(opens(missed(0.505), left), false);
    assert.equal(opens(missed(-0.505), left), false);
    assert.equal(opens(missed(0.6), left), true);
    // The directions of one place are missed together, 0.3 m and 0.4 m make 0.5 m.
    assert.equal(opens(missed(0.5), [posed(2, [nearest(0.3), nearest(0.4)])]), false);
  });

  test("only a pose at rest that opened as much has answered", (): void => {
    const met: IAutoMovieStagingOutcome = { type: "met", remains: { value: 0, unit: "m" }, by: "samples" };
    const undecided: IAutoMovieStagingOutcome = { type: "undecided", reason: "The rounds were used up.", termination: "exhausted" };
    assert.equal(opens(missed(0.5), []), true);
    assert.equal(opens(missed(0.5), [posed(2, [met])]), true);
    assert.equal(opens(missed(0.5), [posed(2, [undecided])]), true);
    assert.equal(opens(missed(0.5), [posed(2, [nearest(0.5)], [0])]), true);
    assert.equal(opens(missed(0.5), [posed(2, [nearest(0.5)], [0, 1, 2])]), false);
  });

  test("between two poses both have to miss it", (): void => {
    assert.equal(opens(missed(0.5), [posed(1, [nearest(0.5)]), posed(3, [nearest(0.4)])]), false);
    assert.equal(opens(missed(0.5), [posed(1, [nearest(0.4)]), posed(3, [nearest(0.4)])]), true);
    assert.equal(opens(missed(0.5), [posed(1, [nearest(0.5)])]), true);
    assert.equal(opens(missed(0.5), [posed(3, [nearest(0.5)])]), true);
  });

  test("a body that tips over waits for the movement of its mass, and only one whose mass does not lead its root asks its joints", (): void => {
    const tipped: Violation = {
      ...missed(0.2), statement: -1,
      of: { type: "limit", body: "arm", part: "arm", field: "support", limit: { value: 0, unit: "m" } } as Violation["of"],
    };
    const mass = (body: number, start: number, end: number, leads: boolean = false) =>
      [{ bodies: Int32Array.of(body), interval: { start, end }, leads }] as unknown as IMovement["masses"];
    assert.equal(opens(tipped, []), false);
    assert.equal(opens(tipped, [], mass(1, 0, 4)), false);
    assert.equal(opens(tipped, [], mass(0, 3, 4)), false);
    assert.equal(opens(tipped, [], mass(0, 1, 4)), true);
    assert.equal(opens(tipped, [], mass(0, 1, 4, true)), false);
  });

  test("what is left keeps its span and takes over its second", (): void => {
    const [span] = mendableSpans(
      [{ ...SPAN, violations: Int32Array.of(0, 1) }],
      [missed(0.5), { ...missed(0.1, 2.5), statement: 8 }],
      { masses: [] },
      [posed(2, [nearest(0.5)])],
      TOLERANCE,
    );
    assert.deepEqual([[...span!.violations], [...span!.seconds], span!.worst], [[1], [2.5], 2.5]);
  });

  test("a goal out of reach is asked by the pose that leads there and by no second one", (): void => {
    /** Poses that are solved before and behind the first look, for a tip that reaches 1 m. */
    const play = (place: { readonly x: number; readonly y: number; readonly z: number }) => {
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "reach", end: atMoment("end"),
        bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 0.5, 20), { place: TRIAL_ORIGIN }, true)],
        statements: [
          momentAt("start", 0), momentAt("middle", 1), momentAt("end", 2),
          goalOnPlace("reach", atMoment("middle"), onBody("arm", "tip"), place),
        ],
      });
      let looks: number = 0;
      const solves: [before: number, behind: number] = [0, 0];
      const played = playSteps({
        ...timed, passes: {
          ...timed.passes,
          solvePose: (unit, props) => {
            ++solves[looks === 0 ? 0 : 1];
            return timed.passes.solvePose(unit, props);
          },
          checkBase: (unit, props) => {
            ++looks;
            return timed.passes.checkBase(unit, props);
          },
        },
      }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
      assert.ok(played.type === "played");
      return { solves, looks, missed: played.checked.violations.map(({ remains }) => Math.abs(remains.value)), held: played.held };
    };
    const far = play({ x: 0.9, y: 0, z: 1.2 });
    assert.ok(far.solves[0] > 0);
    assert.equal(far.solves[1], 0, JSON.stringify(far));
    assert.equal(far.looks, 1);
    // The miss is told as before, 0.5 m beyond the arm.
    assert.ok(far.missed.length === 1 && Math.abs(far.missed[0]! - 0.5) <= 0.001, JSON.stringify(far));
    assert.ok(far.held.some(({ type }) => type === "impossible" || type === "nearest"));
    assert.deepEqual(play({ x: 0.45, y: 0, z: 0.6 }).missed, []);
  });
});
