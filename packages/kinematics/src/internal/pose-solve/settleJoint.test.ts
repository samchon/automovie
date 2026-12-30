import type { IAutoMovieResolvedRig, IAutoMovieRigComfort, IAutoMovieRigSite, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { findReads } from "../staging-reading/findReads";
import { bindPoses } from "../target-solving/bindPoses";
import { solveMoment } from "../target-solving/solveMoment";
import { bindPasses } from "../test/bindPasses";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { goalOnValue } from "../test/trial/goalOnValue";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { wishFrame } from "../test/wishFrame";
import { settleJoint } from "./settleJoint";
import { solvePose } from "./solvePose";

test("a centred point on a stated slide has the full pose answer without a search", (): void => {
  const rig = drawChain("reach", [{
    length: 0.25, motion: { type: "axes", axes: [{
      id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: 0,
    }] },
  }]);
  const ask = (x: number) => {
    const stated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [
        baseOf("base", "reach", spanOf(atMoment("start"), atMoment("last")), ["start", "last"].map((name, i) => ({
          at: atMoment(name), values: [{ of: "joint-1", axis: "along", value: i / 2 }],
        }))),
        goalOnPlace("point", atMoment("start"), onBody("reach", "tip"), { x, y: 0.25, z: 0 }),
      ],
    });
    return { question: askPose(stated), bases: [stated.numbers.get("base")!] };
  };
  const { question, bases } = ask(0);
  const known = settleJoint(question, bases);
  assert.ok(known);
  assert.equal(known.rounds, 0);
  assert.equal(known.answers.length, 3);
  const searched = acceptStaged(solvePose(question));
  assert.deepEqual(known, { ...searched, rounds: 0 });
  assert.equal(settleJoint(question), null);
  assert.equal(settleJoint({ ...question, habits: Int32Array.of(0) }, bases), null);
  assert.equal(settleJoint(ask(0.0005).question, bases), null);
  assert.equal(settleJoint(ask(0.125).question, bases), null);
});

describe("A joint of which nothing but its own value is asked", (): void => {
  const wish = (value: number, spread: number, rank: number = 10): IAutoMovieStagingStatement => ({
    ...goalOnValue({ id: `at ${value} by ${rank}`, at: atMoment("start"), body: "hand", of: "joint-1", axis: "turn", value, spread }), rank,
  });

  /** Ask for the first of two hinges, which turns from 0 to 90 degrees. */
  const ask = (
    statements: readonly IAutoMovieStagingStatement[],
    at: number,
    comfort?: IAutoMovieRigComfort,
  ): AutoMovieKinematicsPoseSolve.IProps => {
    const base: AutoMovieKinematicsPoseSolve.IProps = askPose(stateBodies({
      bodies: [{
        fixed: true,
        rig: drawChain("hand", [{ length: 0.1, freedom: { range: { least: 0, most: 90 }, rest: 10, ...(comfort === undefined ? {} : { comfort }) } }, { length: 0.1 }]),
      }],
      statements,
    }));
    return {
      ...base,
      part: { ...base.part, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }] },
      near: { bodies: base.near.bodies.map((one) => ({ ...one, values: Float64Array.of(at, 25) })) },
      costs: Float64Array.of(comfort === undefined ? 1 : 1e-6), habits: Int32Array.from(comfort === undefined ? [] : [0]),
    };
  };
  const EASY: IAutoMovieRigComfort = { type: "square", below: 2, above: 1 };

  test("stands where a search would leave it, with the same answers and limits", (): void => {
    for (const [name, question, value] of [
      ["it is there already", ask([wish(30, 3)], 30), 30],
      ["from below it goes to the nearer border", ask([wish(30, 3)], 12), 27],
      ["its comfort draws it to the border beside its rest", ask([wish(30, 3)], 30, EASY), 27],
      ["its rest lies within the borders", ask([wish(12, 5)], 14, EASY), 10],
      ["two wishes leave what they share", ask([wish(30, 3), wish(36, 4, 20)], 50), 33],
      ["the range ends before the wish does", ask([wish(88, 4)], 95), 90],
    ] as const) {
      const known: AutoMovieKinematicsPoseSolve.ISolved | null = settleJoint(question);
      assert.ok(known !== null, name);
      const searched: AutoMovieKinematicsPoseSolve.ISolved = acceptStaged(solvePose(question));
      const [own, other] = [known, searched].map(({ pose }) => Array.from(pose.bodies[0]!.values));
      assert.equal(own![1], 25, name);
      assert.ok(Math.abs(own![0]! - value) < 1e-3, `${name}: ${own![0]}`);
      assert.ok(Math.abs(own![0]! - other![0]!) < 1e-3, `${name}: ${own![0]} and ${other![0]}`);
      const told = ({ answers, limits, stopped, eased }: AutoMovieKinematicsPoseSolve.ISolved): unknown =>
        [answers.map(({ statement, pair, part, outcome }) => [statement, pair, part, outcome.type]), limits, stopped, eased];
      assert.deepEqual(told(known), told(searched), name);
      assert.equal(known.rounds, 0, name);
    }
  });

  test("the moment settles a free hinge without a search but sends a bounded reach through the solver", (): void => {
    const { staging, part, near, second, side, seconds } = ask([wish(30, 3)], 12);
    const passes = bindPasses();
    const calls: string[] = [];
    for (const bounded of [false, true]) {
      const solved = acceptStaged(solveMoment({
        passes: {
          ...passes,
          solvePose: (unit, props) => {
            calls.push(unit);
            return passes.solvePose(unit, props);
          },
        },
        staging, reads: findReads(staging), unit: "joint", second, side, seconds,
        order: { parts: [part], carried: [], shared: [], given: new Int32Array(), masses: [] },
        near, guess: null, kept: [], ways: [], rolled: [], tied: [], masses: [], solids: null,
        stated: () => true, bases: [], tracks: [],
        ...(bounded ? { reach: { from: near, over: 1 } } : {}),
      }));
      assert.deepEqual(calls, bounded ? ["joint/hand"] : []);
      assert.equal(solved.parts.length, 1);
      assert.ok(Math.abs(solved.pose.bodies[0]!.values[0]! - 27) < 1e-3);
      assert.equal(solved.pose.bodies[0]!.values[1], 25);
    }
  });

  test("cover couples a hinge only when the two sites turn relative to each other", (): void => {
    const plate = (id: string, link: string, half: number): IAutoMovieRigSite => ({
      id, on: { type: "link", id: link, frame: TRIAL_ORIGIN }, material: "steel",
      surface: { type: "patch", outline: [
        { x: -half, z: -half }, { x: half, z: -half }, { x: half, z: half }, { x: -half, z: half },
      ] },
    });
    const question = (link: string) => {
      const rig = drawChain("hand", [{ length: 0.1 }, { length: 0.1 }], {
        sites: [plate("bed", link, 0.1), plate("lid", "link-2", 0.05)],
        relations: [{ id: "rests", type: "covered", of: "lid", on: "bed", tolerance: 0.001 }],
      });
      const base = askPose(stateBodies({ bodies: [{ rig, fixed: true }], statements: [wish(30, 3)] }));
      return {
        ...base, costs: Float64Array.of(1), habits: new Int32Array(),
        part: { ...base.part, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }] },
      };
    };
    assert.equal(settleJoint(question("link-1"))?.rounds, 0);
    assert.equal(settleJoint(question("base")), null);
    const measurements: number[] = [];
    for (const count of [4, 8]) {
      const base = bindPasses();
      let searches = 0;
      const passes = { ...base, ...bindPoses({
        ...base,
        solvePose(unit, props) {
          ++searches;
          return base.solvePose(unit, props);
        },
      }) };
      const original = question("link-1");
      const { part, near, seconds, side, second } = original;
      const reads = findReads(original.staging);
      const body = original.staging.bodies[0]!;
      let visits = 0;
      const same = {
        ...original.staging,
        bodies: [{ ...body, rig: {
          ...body.rig, rig: {
            ...body.rig.rig,
            get relations() {
              ++visits;
              return body.rig.rig.relations!;
            },
          },
        } }],
      };
      const solve = (staging: typeof original.staging) => acceptStaged(solveMoment({
        passes, staging, reads, unit: "covered", second, side, seconds,
        order: { parts: [part], carried: [], shared: [], given: new Int32Array(), masses: [] },
        near, guess: null, kept: [], ways: [], rolled: [], tied: [], masses: [], solids: null,
        stated: () => true, bases: [], tracks: [],
      }));
      const cold = solve(original.staging);
      assert.equal(cold.parts[0]!.rounds, 0);
      for (let i = 0; i < count; ++i) assert.deepEqual(solve(same), cold);
      // Moving the bed to the fixed link makes the cover depend on this hinge.
      assert.equal(searches, 0);
      solve(question("base").staging);
      assert.equal(searches, 1);
      assert.deepEqual(solve(same), cold);
      assert.equal(searches, 1);
      measurements.push(visits);
    }
    assert.deepEqual(measurements, [1, 1]);
  });

  test("a loop below the hinge leaves it independent but crossing the hinge or multiplying by it ties it", (): void => {
    const asked = ask([wish(30, 3)], 12);
    const body = asked.staging.bodies[0]!;
    const answer = (law: IAutoMovieResolvedRig.ICoupling) => settleJoint({
      ...asked,
      staging: { ...asked.staging, bodies: [{ ...body, rig: { ...body.rig, couplings: [law] } }] },
    });
    const loop = (link: number): IAutoMovieResolvedRig.ILoop => ({
      type: "loop", a: { link, transform: TRIAL_ORIGIN }, b: { link: 2, transform: TRIAL_ORIGIN },
      hold: { x: { type: "held", value: 0 } },
    });
    assert.deepEqual(answer(loop(1)), settleJoint(asked));
    assert.equal(answer(loop(1))?.rounds, 0);
    assert.equal(answer(loop(0)), null);
    assert.equal(answer({
      type: "sum", coordinates: Int32Array.of(1), times: Int32Array.of(0), factors: Float64Array.of(1),
      least: 0, most: 100,
    }), null);
  });

  test("is left to a search when no value serves all or more is asked", (): void => {
    const far = ask([wish(200, 1)], 30);
    const tip = ask([wish(30, 3), wishFrame({ id: "tip", of: onBody("hand", "tip"), hold: { y: 0.15 } })], 30);
    const both = ask([wish(30, 3)], 30);
    const turning = ask([wish(30, 3)], 30);
    const still = { x: 0, y: 0, z: 0 };
    for (const [name, question] of [
      ["behind the range", far],
      ["apart from each other", ask([wish(30, 3), wish(60, 3, 20)], 30)],
      ["beside a place", tip],
      ["with another joint", { ...both, part: { ...both.part, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }] } }],
      ["with its rate", { ...turning, near: { bodies: turning.near.bodies.map((one) => ({ ...one, rates: Float64Array.of(0, 0), velocity: { linear: still, angular: still } })) } }],
    ] as const)
      assert.equal(settleJoint(question), null, name);
  });

  test.each([true, false])("coincident frame goals and a pinned contact need no pose search with the root closed, fixed %s", (fixed) => {
    const rig = drawChain("arm", [{ length: 0.5, freedom: { range: { least: -90, most: 90 }, rest: 0 } }]);
    const tip = onBody("arm", "tip");
    const run = (count: number, offset: number, speed: boolean = false, angle?: number) => {
      const stated = stateBodies({
        bodies: [{ rig, fixed }],
        statements: [
          {
            type: "relation", id: "pin", meet: "frames", during: spanOf(atMoment("start"), atMoment("last")),
            a: { type: "world" }, b: tip, hold: { y: { type: "held", value: 0.5 } },
          },
          ...(angle === undefined ? [] : [goalOnValue({
            id: "rest", at: atMoment("start"), body: "arm", of: "joint-1", axis: "turn",
            value: angle, spread: 1,
          })]),
          ...Array.from({ length: count }, (_, i) => wishFrame({
            id: "reach" + i, of: tip, rank: count - i,
            hold: { x: i === count - 1 ? offset : 0, y: { type: "bounded", least: 0.4, most: 0.6 } },
            ...(speed && i === count - 1 && {
              speed: { velocity: { linear: { x: 1, y: 0, z: 0 } }, speedTolerance: 0.001 },
            }),
          })),
        ],
      });
      const question = askPose({
        ...stated, unknowns: stated.unknowns.map((one) => ({ ...one, root: false })),
      }, { habits: Int32Array.of(0) });
      const { staging, part, near, second, side, seconds } = question;
      const passes = bindPasses();
      let calls: number = 0;
      const knot = acceptStaged(solveMoment({
        passes: { ...passes, solvePose: (unit, props) => {
          ++calls;
          return passes.solvePose(unit, props);
        } },
        staging, reads: findReads(staging), unit: "pin", second, side, seconds,
        order: { parts: [part], carried: [], shared: [], given: new Int32Array(), masses: [] },
        near, guess: null, kept: [], ways: [], rolled: [], tied: [], masses: [], solids: null,
        stated: () => false, bases: [], tracks: [],
      }));
      return { calls, solved: knot.parts[0]!, question };
    };
    for (const count of [4, 8]) {
      const exact = run(count, 0);
      assert.equal(exact.calls, 0);
      const full = acceptStaged(solvePose(exact.question));
      assert.deepEqual(exact.solved, { ...full, rounds: 0 });
      if (!fixed) {
        const { part } = exact.question;
        const open = { ...part, unknowns: part.unknowns.map((one) => ({ ...one, root: true })) };
        assert.equal(settleJoint({ ...exact.question, part: open }, [], undefined, true), null);
      }
      assert.equal(run(count, 0.0005).calls, 1);
      assert.equal(run(count, 0.02).calls, 1);
      assert.equal(run(count, 0, true).calls, 1);
      const mixed = run(count, 0, false, 1);
      assert.deepEqual(mixed.solved, { ...acceptStaged(solvePose(mixed.question)), rounds: 0 });
      assert.equal(mixed.calls, 0);
      assert.equal(run(count, 0, false, 2).calls, 1);
    }
  });

  test("a hinge whose stated base meets a frame goal with zero residual settles with zero solvePose calls (#8558)", (): void => {
    const craneRig = drawChain("crane", [
      {
        length: 0.5,
        motion: {
          type: "axes",
          axes: [
            {
              id: "lift",
              motion: "turn",
              direction: { x: 0, y: 0, z: 1 },
              range: { least: -90, most: 90 },
              rest: 0,
            },
          ],
        },
      },
    ]);
    const build = (targetY: number, baseAngle: number = 0) => {
      const stated = stateBodies({
        bodies: [{ rig: craneRig, fixed: true }],
        statements: [
          baseOf(
            "base",
            "crane",
            spanOf(atMoment("start"), atMoment("last")),
            ["start", "last"].map((name) => ({
              at: atMoment(name),
              values: [{ of: "joint-1", axis: "lift", value: baseAngle }],
            })),
          ),
          goalOnPlace("tip-y", atMoment("start"), onBody("crane", "tip"), { x: 0, y: targetY, z: 0 }),
        ],
      });
      return {
        question: askPose(stated),
        bases: [stated.numbers.get("base")!],
        reads: findReads(stated.staging),
      };
    };

    // Exact zero residual at lift = 0 deg (tip is at (0, 0.5, 0)): 0 solvePose calls, exact parity with solvePose.
    const met = build(0.5);
    const known = settleJoint(met.question, met.bases);
    assert.ok(known !== null);
    assert.equal(known.rounds, 0);
    const searched = acceptStaged(solvePose(met.question));
    assert.deepEqual(known, { ...searched, rounds: 0 });

    const runMoment = (built: ReturnType<typeof build>, count: number = 1) => {
      const passes = bindPasses();
      let poseCalls: number = 0;
      const countedPasses = {
        ...passes,
        solvePose: (unit: string, p: AutoMovieKinematicsPoseSolve.IProps) => {
          ++poseCalls;
          return passes.solvePose(unit, p);
        },
      };
      const { staging, part, near, second, side, seconds } = built.question;
      let lastSolved = null;
      for (let i: number = 0; i < count; ++i) {
        lastSolved = acceptStaged(
          solveMoment({
            passes: countedPasses,
            staging,
            reads: built.reads,
            unit: `crane-${i}`,
            second,
            side,
            seconds,
            order: { parts: [part], carried: [], shared: [], given: new Int32Array(), masses: [] },
            near,
            guess: null,
            kept: [],
            ways: [],
            rolled: [],
            tied: [],
            masses: [],
            solids: null,
            stated: () => true,
            bases: built.bases,
            tracks: [],
          }),
        );
      }
      return { poseCalls, solved: lastSolved! };
    };

    // N vs 2N already-satisfied independent keys: 0 solvePose calls for both.
    assert.equal(runMoment(met, 4).poseCalls, 0);
    assert.equal(runMoment(met, 8).poseCalls, 0);

    // Negative controls: within-tolerance non-zero residual (0.5 mm), genuine small-turn displacement (2 mm),
    // comfort habit, missing base, and joint at range boundary all fall through to solvePose.
    const withinTol = build(0.5005);
    assert.equal(settleJoint(withinTol.question, withinTol.bases), null);
    assert.equal(runMoment(withinTol).poseCalls, 1);

    const displaced = build(0.498);
    assert.equal(settleJoint(displaced.question, displaced.bases), null);
    assert.equal(runMoment(displaced).poseCalls, 1);

    assert.equal(settleJoint(met.question), null);
    assert.equal(settleJoint({ ...met.question, habits: Int32Array.of(0) }, met.bases), null);
    // Joint sitting right at its range boundary (+90 deg, tip at (-0.5, 0, 0)) must fall through to solvePose.
    const atLimitBase = build(0, 90);
    const atLimitQuestion = {
      ...atLimitBase.question,
      near: {
        bodies: atLimitBase.question.near.bodies.map((one) => ({
          ...one,
          values: Float64Array.of(90),
        })),
      },
    };
    assert.equal(settleJoint(atLimitQuestion, atLimitBase.bases), null);

    // AST-UT-02 exact shape: no active base at t = 2 s (`bases: []`, `stated: () => false`, `lift` in `habits`
    // with no comfort pull, `near = rest = 0 deg` meeting `y = 0.5` with zero residual) -> 0 solvePose calls!
    const runUnstated = (built: ReturnType<typeof build>) => {
      const passes = bindPasses();
      let poseCalls: number = 0;
      const countedPasses = {
        ...passes,
        solvePose: (unit: string, p: AutoMovieKinematicsPoseSolve.IProps) => {
          ++poseCalls;
          return passes.solvePose(unit, p);
        },
      };
      const { staging, part, near, second, side, seconds } = built.question;
      acceptStaged(
        solveMoment({
          passes: countedPasses,
          staging,
          reads: built.reads,
          unit: "crane-unstated",
          second,
          side,
          seconds,
          order: { parts: [part], carried: [], shared: [], given: new Int32Array(), masses: [] },
          near,
          guess: null,
          kept: [],
          ways: [],
          rolled: [],
          tied: [],
          masses: [],
          solids: null,
          stated: () => false,
          bases: [],
          tracks: [],
        }),
      );
      return poseCalls;
    };
    assert.equal(runUnstated(met), 0);
    assert.equal(runUnstated(displaced), 1);

    // Negative control: unstated joint WITH comfort whose current value is away from comfort rest must call solvePose.
    const comfortRig = drawChain("comfort-crane", [
      {
        length: 0.5,
        motion: {
          type: "axes",
          axes: [
            {
              id: "lift",
              motion: "turn",
              direction: { x: 0, y: 0, z: 1 },
              range: { least: -90, most: 90 },
              rest: 10,
              comfort: EASY,
            },
          ],
        },
      },
    ]);
    const comfortStated = stateBodies({
      bodies: [{ rig: comfortRig, fixed: true }],
      statements: [
        goalOnPlace("tip-y", atMoment("start"), onBody("comfort-crane", "tip"), { x: 0, y: 0.5, z: 0 }),
      ],
    });
    const comfortQ = askPose(comfortStated);
    const comfortAtZero = {
      ...comfortQ,
      habits: Int32Array.of(0),
      near: {
        bodies: comfortQ.near.bodies.map((one) => ({ ...one, values: Float64Array.of(0) })),
      },
    };
    assert.equal(settleJoint(comfortAtZero, [], undefined, true), null);
  });
});
