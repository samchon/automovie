import { AutoMovieEngineMotionBound } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResolveContactEvents,
  IAutoMovieResolveContactEventsAffinePath,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Locates sphere contact from its world path and certifies occurrence.
 *
 * Scenarios:
 * 1. An affine crossing finds 0.6 s within 1 ns and roundoff-scale witnesses.
 * 2. A brief passage falls between 30 Hz observations. Its tangent counterpart
 *    encloses a root that cannot be represented in binary64 seconds.
 * 3. Initial overlap, initial touch while departing and reserved terminal
 *    touch have separate classifications.
 * 4. A rigid path proves clearance when travel suffices. A loose continuous
 *    bound exhausts its declared 64 samples and retains the possible window.
 * 5. Bounded rigid subdivision encloses a brief passage between observations,
 *    proves clearance before it and retains the uncovered tail of a query.
 * 6. A closing touch is still terminal. A later inside sample leaves the result
 *    unresolved when a loose bound cannot rule out an earlier contact.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Gives the clock, tolerance, geometry and uncertainty cases.
 * @evidence contracts/development/testing.md#behavioral-verification Observes only public prepared, sampled, first and terminal results.
 * @evidence contracts/development/testing.md#independent-expectations The sphere cast reduces to radius-sum separation. The affine and rigid passages each have an independent quadratic for entry. The loose default bound advances exactly 2^-10 seconds per evaluation.
 */
export function test_engine_geometry_continuous_contact(): void {
  const interval = { start: 0, end: 1 };
  const a: IAutoMoviePhysicalShapeSphere = {
    id: "a",
    kind: "sphere",
    material: "solid",
    radius: 0.5,
    transform: pose(0),
  };
  const b: IAutoMoviePhysicalShapeSphere = { ...a, id: "b" };
  const geometry = AutoMovieEngineMotionBound.timeOfImpact(a, b);
  if (!geometry.success) throw new Error("Expected a sphere pair.");
  const pair: AutoMovieEngineMotionBound.IImpactBinding = geometry.value;
  function bind(
    a: IAutoMovieResolveContactEvents.IContinuousPath,
    b: IAutoMovieResolveContactEvents.IContinuousPath,
  ): AutoMovieEngineMotionBound.IImpact {
    const binding = pair.preparePaths(a, b);
    if (!binding.success) throw new Error("Expected covered sphere paths.");
    return binding.value;
  }
  const crossing = bind(affine(-5, 10), affine(2)).first(interval);
  const first = crossing.type === "hits" ? crossing.hits[0] : undefined;
  TestValidator.predicate(
    "affine entry and supports",
    first?.contact === "crossing" &&
      nclose(first.time, 0.6, 1e-9) &&
      first.witness !== undefined &&
      nclose(first.witness.pointA.x, 1.5, 1e-12) &&
      nclose(first.witness.pointB.x, 1.5, 1e-12),
  );

  const fast = bind(affine(-1, 100, 0.99), affine(0));
  const fastEntry = fast.first(interval);
  TestValidator.predicate(
    "brief passage",
    fastEntry.type === "hits" &&
      nclose(fastEntry.time, 0.008589326402, 1e-6) &&
      (fast.sample(0)?.lower ?? 0) > 0 &&
      (fast.sample(1 / 30)?.lower ?? 0) > 0,
  );
  const grazing = bind(affine(-1, 100, 1), affine(0)).first({
    start: 0,
    end: 0.01,
  });
  const tangent = grazing.type === "hits" ? grazing.hits[0] : undefined;
  TestValidator.predicate(
    "nonrepresentable tangent owned by rounded end",
    tangent?.contact === "tangent" &&
      tangent.bracket.start < 0.01 &&
      tangent.bracket.end === 0.01 &&
      tangent.upper > 0,
  );

  const overlap = bind(affine(0), affine(0.75)).first(interval);
  const initial = overlap.type === "hits" ? overlap.hits[0] : undefined;
  TestValidator.predicate(
    "initial overlap",
    initial?.contact === "initial-overlap" &&
      nclose(initial.upper, -0.25, 1e-12),
  );
  const departing = bind(affine(0), affine(1, 1)).first(interval);
  TestValidator.predicate(
    "initial touch while departing",
    departing.type === "hits" && departing.hits[0]?.contact === "initial-touch",
  );
  const terminal = bind(affine(0, 2), affine(2));
  TestValidator.equals(
    "half-open end",
    "clear",
    terminal.first({ start: 0, end: 0.5 }).type,
  );
  const closing = terminal.terminal(0.5);
  TestValidator.predicate(
    "reserved closing state",
    closing.type === "hits" && closing.hits[0]?.contact === "terminal-touch",
  );
  TestValidator.equals(
    "invalid query",
    "times",
    terminal.first({ start: 0.5, end: 0 }).type,
  );

  let reads: number = 0;
  const loose = bind(affine(0), {
    type: "rigid",
    speed: [{ ...interval, speed: 1 }],
    at: (): IAutoMovieRigidTransform => {
      ++reads;
      return pose(1 + 2 ** -10);
    },
  });
  const pending = loose.first(interval);
  TestValidator.predicate(
    "bounded unresolved result",
    pending.type === "unresolved" &&
      pending.issues[0]?.reason === "budget" &&
      pending.issues[0].window.start === 64 * 2 ** -10 &&
      reads === 64,
  );
  TestValidator.equals(
    "strict shortfall proves clearance",
    "clear",
    loose.first({ start: 0, end: 2 ** -11 }).type,
  );

  const maximumBracket: number = 1e-7;
  const centre: number = 13 / 64;
  const lateral: number = 15 / 16;
  const speed: number = 128;
  const subgrid = bind(affine(0), {
    type: "rigid",
    speed: [{ ...interval, speed }],
    at: (t: number): IAutoMovieRigidTransform =>
      pose(speed * (t - centre), lateral),
  });
  const expected: number = centre - Math.sqrt(1 - lateral ** 2) / speed;
  const enclosed = subgrid.first(interval, maximumBracket);
  const entry = enclosed.type === "hits" ? enclosed.hits[0] : undefined;
  TestValidator.predicate(
    "a real subgrid witness encloses the earliest crossing",
    entry?.contact === "crossing" &&
      entry.bracket.start <= expected && expected <= entry.bracket.end &&
      entry.bracket.end - entry.bracket.start <= maximumBracket &&
      entry.time < interval.end && entry.upper <= 0 &&
      (subgrid.sample(6 / 30)?.lower ?? 0) > 0 &&
      (subgrid.sample(7 / 30)?.lower ?? 0) > 0 &&
      (subgrid.sample(interval.end)?.lower ?? 0) > 0,
  );
  TestValidator.equals(
    "subdivision proves the prefix clear",
    subgrid.first({ start: 0, end: 1 / 8 }, maximumBracket).type,
    "clear",
  );
  const uncovered = subgrid.first({ start: 3 / 4, end: 5 / 4 }, maximumBracket);
  TestValidator.predicate(
    "the first uncovered second remains unresolved",
    uncovered.type === "unresolved" &&
      uncovered.issues[0]?.reason === "coverage" &&
      uncovered.issues[0].window.start === 1,
  );

  const rigidTerminal = bind(affine(0), {
    type: "rigid",
    speed: [{ ...interval, speed: 1 }],
    at: (t: number): IAutoMovieRigidTransform => pose(2 - t),
  });
  const rigidClosing = rigidTerminal.terminal(interval.end);
  TestValidator.predicate(
    "the half-open subdivision excludes a terminal-only contact",
    rigidTerminal.first(interval, maximumBracket).type === "clear" &&
      rigidClosing.type === "hits" &&
      rigidClosing.hits[0]?.contact === "terminal-touch",
  );
  TestValidator.equals(
    "the requested bracket width must be finite",
    rigidTerminal.first(interval, Infinity).type,
    "times",
  );

  const obscure = bind(affine(0), {
    type: "rigid",
    speed: [{ ...interval, speed: 1 }],
    at: (t: number): IAutoMovieRigidTransform =>
      pose(1 + 2 ** -14 - Math.max(0, t - 1 / 4)),
  });
  const uncertain = obscure.first(interval, maximumBracket);
  TestValidator.predicate(
    "a known inside sample cannot outrank an uncertified prefix",
    (obscure.sample(1 / 2)?.upper ?? 0) < 0 &&
      uncertain.type === "unresolved" &&
      uncertain.issues[0]?.reason === "budget" &&
      uncertain.issues[0].window.start < 1 / 4,
  );
}

function pose(x: number, y: number = 0): IAutoMovieRigidTransform {
  return { position: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function affine(
  x: number,
  speed: number = 0,
  y: number = 0,
): IAutoMovieResolveContactEventsAffinePath {
  return {
    type: "affine",
    interval: { start: 0, end: 1 },
    origin: pose(x, y),
    velocity: { x: speed, y: 0, z: 0 },
  };
}
