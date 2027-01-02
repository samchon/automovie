import type {
  IAutoMovieCompilerStaging,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingBase,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import { AutoMovieKinematicsStagingPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

function place(z: number): IAutoMovieRigidTransform {
  return { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z } };
}

function walk(kind: "stationary" | "moving" | "following" | "simultaneous" | "partial" | "shortKeys" | "limited"): IAutoMovieStaging {
  const moving: boolean = kind === "moving" || kind === "simultaneous";
  const support: IAutoMovieStagingBody = moving
    ? placeBody("support", createRowRig("platform", ["hinge"]), { place: place(2) })
    : placeBody("support", createBlockRig({
        id: "platform", mass: null, half: { x: 1, y: 1, z: 1 }, sites: [],
      }), { place: place(2) }, true);
  const base = (body: string, end: number): IAutoMovieStagingBase => baseOf(
    body + "Keys", body, spanOf(atMoment("begin"), atMoment("end")),
    [0, 1, 2].map((i) => ({
      at: atMoment("begin", i),
      values: [{ of: "hinge", axis: "turn", value: i === 1 ? 8 : 0, rate: 0 }],
    })), {
      root: {
        ...(body === "actor" && (kind === "following" || kind === "simultaneous") && { in: onBody("support") }),
        keys: [0, 1, 2].map((i) => ({ at: atMoment("begin", i), place: place(i * end / 2) })),
      },
    },
  );
  const actor: IAutoMovieStagingBase = base("actor", 1);
  return {
    ...TRIAL_SETTING, id: "walk", end: atMoment("end"),
    bodies: [support, placeBody("actor", createRowRig("walker", ["hinge"],
      kind === "limited" ? { acceleration: 47.8 } : {}), { in: onBody("support") })],
    statements: [
      momentAt("begin", 0), momentAt("end", 2),
      ...(moving ? [base("support", 0.5)] : []),
      kind === "partial"
        ? { ...actor, during: spanOf(atMoment("begin"), atMoment("begin", 1)), keys: actor.keys.slice(0, 2),
            root: { keys: actor.root!.keys.slice(0, 2) } }
        : kind === "shortKeys" ? { ...actor, root: { keys: actor.root!.keys.slice(0, 2) } } : actor,
    ],
  };
}

interface IRead {
  readonly answer: ReturnType<IAutoMovieCompilerStaging["compile"]> | ReturnType<IAutoMovieCompilerStaging["motion"]>;
  readonly checks: number;
  readonly reports: number;
  readonly services: readonly string[];
}

function read(staging: IAutoMovieStaging, report: boolean, allow: boolean, success: boolean = true): IRead {
  const play: typeof AutoMovieKinematicsStagingPlaying.play = AutoMovieKinematicsStagingPlaying.play;
  using observed = vi.spyOn(AutoMovieKinematicsStagingPlaying, "play").mockImplementation((input) =>
    play(allow ? input : { ...input, passes: { ...input.passes, canPlayBase: () => false } }));
  const events: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" || type === "service") events.push(name);
    },
  });
  const answer: IRead["answer"] = report
    ? compiler.staging.compile({ staging })
    : compiler.staging.motion({ staging });
  assert.ok(observed.mock.calls.length > 0);
  assert.equal(answer.success, success, answer.success ? "" : JSON.stringify(answer.errors));
  return {
    answer,
    checks: events.filter((name) => name === "stagingCompilation.check").length,
    reports: events.filter((name) => name === "stagingCompilation.report").length,
    services: events.filter((name) =>
      name === "stagingCompilation.clearances" || name === "stagingCompilation.check"),
  };
}

test.each([false, true])("a floor-relative start needs one whole check with report %s", (report: boolean) => {
  const staging: IAutoMovieStaging = walk("stationary");
  const ordinary: IRead = read(staging, report, false);
  const joined: IRead = read(staging, report, true);
  assert.equal(ordinary.checks, 3);
  assert.equal(joined.checks, 1);
  assert.equal(joined.reports, report ? 1 : 0);
  assert.deepEqual(joined.answer, ordinary.answer);
});

test.each(["moving", "following", "simultaneous", "partial", "shortKeys"] as const)("retain separate checks for a %s base", (kind) => {
  const staging: IAutoMovieStaging = walk(kind);
  const ordinary: IRead = read(staging, true, false);
  assert.ok(ordinary.checks > 1);
  assert.deepEqual(read(staging, true, true), ordinary);
});

test.each(["world", "stationary", "following", "shortKeys", "limited"] as const)(
  "a second keyed mover preserves separate clocks and findings with a %s start or constraint",
  (kind) => {
    const source: IAutoMovieStaging = walk(kind === "world" ? "stationary" : kind);
    const keys: IAutoMovieStagingBase | undefined = source.statements.find(
      (statement) => statement.type === "base",
    );
    assert.ok(keys);
    const staging: IAutoMovieStaging = {
      ...source,
      bodies: [
        ...(kind === "world"
          ? [placeBody("actor", createRowRig("roller", ["hinge"]), { place: place(2) })]
          : source.bodies),
        placeBody("spindle", createRowRig("axle", ["hinge"]), { place: place(5) }),
      ],
      // Reverse the order of declarations relative to the bodies. The second
      // body has its own full root even if the first follows a frame or stops early.
      statements: [
        { ...keys, id: "spindleKeys", body: "spindle", root: {
          keys: keys.keys.map(({ at }, index) => ({ at, place: place(-index) })),
        } },
        ...source.statements,
      ],
    };
    const ordinary: IRead = read(staging, true, false, kind !== "limited");
    assert.ok(ordinary.checks > 1);
    assert.deepEqual(read(staging, true, true, kind !== "limited"), ordinary);
  },
);

test.each([false, true])("a partial root keeps the limit finding on the full mover, reversed %s", (reverse) => {
  const source: IAutoMovieStaging = walk("shortKeys");
  const partial: IAutoMovieStagingBase | undefined = source.statements.find(
    (statement) => statement.type === "base",
  );
  assert.ok(partial);
  const bodies: IAutoMovieStagingBody[] = [
    placeBody("actor", createRowRig("roller", ["hinge"])),
    placeBody("spindle", createRowRig("axle", ["hinge"], { acceleration: 47.8 })),
  ];
  const staging: IAutoMovieStaging = {
    ...source,
    bodies: reverse ? bodies.reverse() : bodies,
    statements: [...source.statements, {
      ...partial, id: "spindleKeys", body: "spindle", root: {
        keys: partial.keys.map(({ at }, index) => ({ at, place: place(index) })),
      },
    }],
  };
  const ordinary: IRead = read(staging, true, false, false);
  const direct: IRead = read(staging, true, true, false);
  assert.deepEqual(direct, ordinary);
  assert.ok(!direct.answer.success);
  assert.deepEqual(direct.answer.errors.map(({ kind, segments }) => [kind, segments]),
    [["missed", ["bodies", reverse ? 0 : 1]]]);
});

/** Rotation about x leaves the surface gap at 0.8 metres throughout the motion. */
function withGap(row: IAutoMovieRig, gap: number): IAutoMovieRig {
  return {
    ...row,
    materials: [{ id: "steel" }],
    links: row.links.map((link, x) => ({
      ...link,
      solids: [{
        kind: "sphere", id: "ball" + x, material: "steel", radius: 0.1,
        transform: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } },
      }],
    })),
    relations: [{ type: "apart", id: "reach", a: ["root"], b: ["hingeLink"], gap, tolerance: 0.001 }],
  };
}

function constrained(kind: "stationary" | "shortKeys"): IAutoMovieStaging {
  const source: IAutoMovieStaging = walk(kind);
  return {
    ...source,
    bodies: [source.bodies[0]!, placeBody("actor", withGap(createRowRig("arm", ["hinge"]), 0.7),
      { in: onBody("support") })],
  };
}

test.each(["stationary", "shortKeys"] as const)("internal distances retain the %s check order", (kind) => {
  const staging: IAutoMovieStaging = constrained(kind);
  for (const report of [false, true]) {
    const ordinary: IRead = read(staging, report, false);
    assert.equal(ordinary.checks, 3);
    assert.equal(ordinary.services.filter((name) => name === "stagingCompilation.clearances").length, 3);
    assert.equal(ordinary.reports, report ? 1 : 0);
    assert.deepEqual(read(staging, report, true), ordinary);
  }
});

test("two missed internal distances retain ordered public body findings", () => {
  const staging: IAutoMovieStaging = {
    ...walk("moving"),
    bodies: ["support", "actor"].map((name) =>
      placeBody(name, withGap(createRowRig(name + "Rig", ["hinge"]), 0.9))),
  };
  const ordinary: IRead = read(staging, true, false, false);
  assert.deepEqual(read(staging, true, true, false), ordinary);
  assert.ok(!ordinary.answer.success);
  assert.deepEqual(ordinary.answer.errors.filter(({ kind }) => kind === "missed").map(({ segments }) => segments),
    [["bodies", 0], ["bodies", 1]]);
});

test("refusing the second internal clearance stops the same public play", () => {
  const staging: IAutoMovieStaging = constrained("stationary");
  const refused: Error = new Error("Refused clearance");
  const run = (allow: boolean): string[] => {
    const play: typeof AutoMovieKinematicsStagingPlaying.play = AutoMovieKinematicsStagingPlaying.play;
    using observed = vi.spyOn(AutoMovieKinematicsStagingPlaying, "play").mockImplementation((input) =>
      play(allow ? input : { ...input, passes: { ...input.passes, canPlayBase: () => false } }));
    const order: string[] = [];
    let calls: number = 0;
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type !== "service") return;
        order.push(name);
        if (name === "stagingCompilation.clearances" && ++calls === 2) throw refused;
      },
    });
    assert.throws(() => compiler.staging.compile({ staging }), (error) => error === refused);
    assert.ok(observed.mock.calls.length > 0);
    assert.equal(calls, 2);
    return order;
  };
  assert.deepEqual(run(true), run(false));
});

test.each([0, 3])("the second hinge retimes a shared end with endpoint rates of %i deg/s", (rate) => {
  const names: readonly string[] = ["wheel", "axle"];
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "gears", end: atMoment("end"),
    bodies: names.map((name, index) => placeBody(
      name, createRowRig(name + "Rig", ["hinge"], index === 1 ? { speed: 3 } : {}),
      { place: place(index) },
    )),
    statements: [
      momentAt("begin", 0),
      { type: "instant", id: "end", bounds: [
        { after: atMoment("begin"), least: 2, most: 8, prefers: 2 },
      ] },
      ...names.map((name) => baseOf(
        name + "Keys", name, spanOf(atMoment("begin"), atMoment("end")),
        ["begin", "end"].map((id, index) => ({
          at: atMoment(id), values: [{ of: "hinge", axis: "turn", value: 8 * index, rate }],
        })),
        { root: { keys: ["begin", "end"].map((id, index) => ({ at: atMoment(id), place: place(index) })) } },
      )),
    ],
  };
  // At the earliest feasible mean speed, a straight line fits. A cubic
  // starting and ending at rest still exceeds the speed limit inside.
  const ordinary: IRead = read(staging, true, false, rate === 3);
  const direct: IRead = read(staging, true, true, rate === 3);
  assert.deepEqual(direct, ordinary);
  const { value } = direct.answer;
  assert.ok(value && "report" in value);
  // Eight degrees at no more than three degrees per second cannot fit the preference.
  assert.equal(value.motion.interval.end, 8 / 3);
  const measured: IAutoMovieStaging = {
    ...staging,
    bodies: [staging.bodies[0]!, placeBody("axle",
      withGap(createRowRig("axleRig", ["hinge"], { speed: 3 }), 0.7), { place: place(1) })],
  };
  const checked: IRead = read(measured, true, false, rate === 3);
  assert.deepEqual(read(measured, true, true, rate === 3), checked);
  assert.ok(checked.answer.value && "report" in checked.answer.value);
  assert.equal(checked.answer.value.motion.interval.end, 8 / 3);
  assert.ok(checked.services.includes("stagingCompilation.clearances"));
  if (!direct.answer.success)
    assert.deepEqual(direct.answer.errors.map(({ kind, segments }) => [kind, segments]),
      [["missed", ["bodies", 1]]]);
});

test("a missed acceleration limit keeps the actor's clock, rounds and ordered findings", () => {
  const staging: IAutoMovieStaging = walk("limited");
  const ordinary: IRead = read(staging, true, false, false);
  const joined: IRead = read(staging, true, true, false);
  assert.deepEqual(joined.answer, ordinary.answer);
  assert.ok(!joined.answer.success);
  assert.deepEqual(joined.answer.errors.map(({ kind, segments }) => [kind, segments]),
    [["missed", ["bodies", 1]]]);
  const { value } = joined.answer;
  assert.ok(value && "report" in value);
  assert.ok(value.report.limits.some(({ limit, answer }) =>
    limit.field === "acceleration" && answer.outcome.type === "nearest"));
});

test.each([false, true])("a replaced checker keeps both body indices and the final error with distances %s", (distances) => {
  const staging: IAutoMovieStaging = distances ? constrained("stationary") : walk("stationary");
  const run = (allow: boolean): ReturnType<IAutoMovieCompilerStaging["compile"]> => {
    const play: typeof AutoMovieKinematicsStagingPlaying.play = AutoMovieKinematicsStagingPlaying.play;
    let calls: number = 0;
    using observed = vi.spyOn(AutoMovieKinematicsStagingPlaying, "play").mockImplementation((input) =>
      play({ ...input, passes: {
        ...input.passes,
        ...(!allow && { canPlayBase: () => false }),
        checkBase: () => ({
          success: false, value: null, errors: [{
            domain: "compiler", producer: "checkBase", kind: "conflict", severity: "error",
            path: "", segments: [], sources: [], iterations: [], value: ++calls,
            expected: "A checked movement", reason: "The check failed.", fix: "Restore the checker.",
          }],
        }),
      } }));
    using compiler = new AutoMovieCompiler();
    const answer: ReturnType<IAutoMovieCompilerStaging["compile"]> = compiler.staging.compile({ staging });
    assert.ok(observed.mock.calls.length > 0);
    assert.equal(calls, 3);
    assert.ok(!answer.success);
    // Public findings are ordered by path. The whole-stage error precedes both bodies.
    assert.deepEqual(answer.errors.map(({ segments, value }) => [segments, value]),
      [[[], 3], [["bodies", 0], 1], [["bodies", 1], 2]]);
    return answer;
  };
  assert.deepEqual(run(true), run(false));
});
