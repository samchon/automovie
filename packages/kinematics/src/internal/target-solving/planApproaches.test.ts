import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { rootSections } from "../root-carrying/rootSections";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";
import { planApproaches } from "./planApproaches";

test.each([8, 16])("approaches read one row for %i independently paced axes", (count) => {
  const rig = createReachRig("rig", Array.from({ length: count }, () => "y" as const), 0.1, 0);
  withTimed({
    ...TRIAL_SETTING, id: "axes", end: atMoment("last"),
    bodies: [placeBody("rig", rig, {}, true)],
    statements: [momentAt("first", 0), momentAt("last", 2), {
      type: "keys", id: "drive", body: "rig", rank: 0, pace: { type: "keyed" },
      keys: ["first", "last"].map((id, i) => ({
        at: atMoment(id),
        values: Array.from({ length: count }, (_, j) => ({ of: "h" + j, value: i * (j + 1) })),
      })),
    }],
  }, (timed) => {
    const index = timed.staging.statements.findIndex(({ statement }) => statement.id === "drive");
    const row = timed.staging.statements[index]!;
    assert.ok(row.statement.type === "keys");
    let visits: number = 0;
    const keys = row.statement.keys.map(({ at, values }) => ({
      at, get values() { ++visits; return values; },
    }));
    const statements = [...timed.staging.statements];
    statements[index] = { ...row, statement: { ...row.statement, keys } };
    const posed = { ...timed, staging: { ...timed.staging, statements } };
    const laid = [{ body: 0, root: false, coordinates: Int32Array.from({ length: count }, (_, i) => i) }];
    const pose = { bodies: [] };
    const asked = [{ statements: Int32Array.of(index), unknowns: laid, after: new Int32Array() }];
    const plans = planApproaches(posed, 0, [{
      second: 2, open: laid, laid, roots: [], near: pose, starts: () => "given",
      statements: [index], knot: { second: 2, pose, asked, parts: [] },
    }]);
    assert.deepEqual(plans.map(({ freedom, paced, stands }) => [freedom, paced, stands]),
      Array.from({ length: count }, (_, i) => [i, { statement: index, interval: { start: 0, end: 2 } }, false]));
    assert.ok(visits > 0 && visits <= keys.length, String(visits));
    visits = 0;
    for (let i = 0; i < count; ++i) {
      const one = [{ ...laid[0]!, coordinates: Int32Array.of(i) }];
      const single = planApproaches(posed, 0, [{
        second: 2, open: one, laid: one, roots: [], near: pose, starts: () => "given",
        statements: [index], knot: { second: 2, pose, asked, parts: [] },
      }]);
      assert.deepEqual(single, [plans[i]]);
    }
    assert.ok(visits > keys.length);
  });
});

test("a free root reaches its stated attitudes at release and catch of an articulated end", (): void => {
  const floor = onBody("ground", "floor");
  const tip = onBody("arm", "tip");
  const free = { type: "open" as const };
  const attitude = (id: string, from: string, at: string, value: number) => ({
    type: "goal" as const, id, when: { type: "moment" as const, at: atMoment(at) },
    approach: { from: atMoment(from) },
    aim: {
      type: "frame" as const, in: floor, frame: onBody("arm"),
      hold: { x: free, y: free, z: free, turnX: { type: "held" as const, value }, turnY: free, turnZ: free },
    },
  });
  withTimed({
    ...TRIAL_SETTING, id: "release", end: atMoment("end"),
    bodies: [placeGround(), placeBody("arm", createReachRig("arm", ["x"], 1, 0))],
    statements: [
      momentAt("start", 0), momentAt("off", 1), momentAt("on", 2), momentAt("end", 3),
      meetAt("first", spanOf(atMoment("start"), atMoment("off")), floor, tip),
      meetAt("last", spanOf(atMoment("on")), floor, tip),
      attitude("release", "start", "off", 10), attitude("catch", "off", "on", -10),
    ],
  }, (timed) => {
    const step = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 1));
    const first = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, step));
    const { targets, plans } = leadTargets(timed, first, step);
    const open = rootSections(timed, true).filter(({ body }) => body === 1);
    assert.deepEqual(open.map(({ by, interval }) => [by, interval.start, interval.end]), [
      ["rest", 0, 1], ["rest", 1, 2], ["rest", 2, 3],
    ]);
    const meetings = plans.filter(({ body, freedom }) => body === 1 && freedom === "root")
      .flatMap(({ meets }) => meets.map(({ time, target }) => [time.begin, targets[target]!.second]));
    assert.deepEqual(meetings, [[0, 1], [1, 2]]);
  });
});

test("an explicit approach times a free base coordinate only up to the wish", (): void => {
  const coordinate = { body: "arm", of: "h0", axis: "turn" };
  const key = (at: string, value: number) => ({
    at: atMoment(at), values: [{ of: "h0", axis: "turn", value, rate: 0 }],
  });
  // A shared approach leads what has to change for the wish, and the base meets this one by itself.
  for (const mode of ["plain", "shared", "timed", "kept"]) {
    withTimed({
      ...TRIAL_SETTING, id: "timed-arm", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("reach", 1), momentAt("end", 2),
        {
          ...baseOf("bend", "arm", spanOf(atMoment("begin")), [key("begin", 0), key("reach", 60), key("end", 0)]),
          ...(mode === "kept" ? { correction: { by: [] } } : {}),
        },
        {
          ...goalOnValue({ id: "reachGoal", at: atMoment("reach"), ...coordinate, value: 60, spread: 0 }),
          ...(mode === "plain" ? {} : { approach: { from: atMoment("begin"), ...(mode === "shared" ? {} : { own: [{ coordinate, later: 0.25 }] }) } }),
        },
      ],
    }, (timed) => {
      const first = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
      const { plans, movement } = leadTargets(timed, first, 0);
      if (mode !== "timed") {
        assert.equal(plans.length, 0);
        return;
      }
      assert.equal(plans.length, 1);
      assert.equal(plans[0]!.start, 0);
      assert.equal(plans[0]!.meets[0]!.time.begin, 0.25);
      assert.equal(plans[0]!.until, 1);
      for (const [second, value] of [[0.25, 0], [1, 60], [2, 0]] as const) {
        const pose = acceptStaged(readPose({
          passes: timed.passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side: "left",
        }));
        near(pose.bodies[0]!.values[0]!, value, TRIAL_SETTING.tolerance.angle, `angle at ${second}`);
      }
    });
  }
});

test("an explicit approach times its departure inside a moving base without flattening the way before it", () => {
  withTimed({
    ...TRIAL_SETTING, id: "departure", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("leave", 0.5), momentAt("reach", 1), momentAt("end", 2),
      baseOf("bend", "arm", spanOf(atMoment("begin")), ["begin", "end"].map((at, index) => ({
        at: atMoment(at), values: [{ of: "h0", axis: "turn", value: index * 60, rate: 0 }],
      }))),
      {
        ...goalOnValue({ id: "reachGoal", at: atMoment("reach"), body: "arm", of: "h0", axis: "turn", value: 50, spread: 0 }),
        approach: { from: atMoment("leave") },
      },
    ],
  }, (timed) => {
    const first = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
    const { plans, movement } = leadTargets(timed, first, 0);
    assert.deepEqual(plans.map(({ start, until }) => [start, until]), [[0.5, 1]]);
    for (const second of [0.25, 0.5]) {
      const read = (pieces: typeof first.pieces) => acceptStaged(readPose({
        passes: timed.passes, staging: timed.staging, pieces, bodies: [0], second, side: "left",
      })).bodies[0]!;
      const base = read(first.pieces);
      const played = read(movement.pieces);
      assert.ok(base.rates![0]! > 0);
      near(played.values[0]!, base.values[0]!, 1e-10, "before leaving the base");
      near(played.rates![0]!, base.rates![0]!, 1e-10, "speed on the base");
    }
  });
});

// With a single hinge the tip stays in the plane normal to the hinge.
// Reaching that plane needs no change to a base which is already there.
for (const [body, axis, length, value] of [["door", "y", 1, 20], ["vane", "x", 3, -40]] as const)
  for (const mode of ["ordinary", "shared", "own", "unnamed start"] as const)
    test(`a free hinge keeps the base ramp unless its own timing changes (${body}, ${mode})`, (): void => {
      const open = { type: "open" as const };
      const coordinate = { body, of: "h0", axis: "turn" };
      // A start that says nothing about a coordinate starts at its first key.
      const initial = mode === "unnamed start" ? {} : { values: [{ of: "h0", axis: "turn", value: 0 }] };
      const delayed = mode === "own" || mode === "unnamed start";
      const key = (time: string) => ({ at: atMoment(time), values: [{ of: "h0", axis: "turn", value, rate: 0 }] });
      withTimed({
        ...TRIAL_SETTING, id: "ramp", end: atMoment("end"),
        bodies: [placeGround(), placeBody(body, createReachRig(body, [axis], length, 0), initial, true)],
        statements: [
          momentAt("start", 0), momentAt("touch", 0.6), momentAt("end", 1),
          baseOf("swing", body, spanOf(atMoment("start")), [key("start"), key("end")], { ramp: 0.3 }),
          meetAt("meet", spanOf(atMoment("touch")), onBody("ground", "floor"), onBody(body, "tip"), {
            hold: { ...(axis === "y" ? { x: open } : { y: open }), z: open, turnX: open, turnY: open, turnZ: open },
            ...(mode === "ordinary" ? {} : {
              begin: { over: 0, approach: {
                from: atMoment("start"), ...(delayed ? { own: [{ coordinate, later: 0.35 }] } : {}),
              } },
            }),
          }),
        ],
      }, (timed) => {
        const step = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 1));
        const first = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, step));
        const { movement, plans } = leadTargets(timed, first, step);
        const read = (pieces: typeof movement.pieces, second: number) => {
          const { bodies } = acceptStaged(readPose({
            passes: timed.passes, staging: timed.staging, pieces, bodies: [1], second, side: "right",
          }));
          assert.deepEqual(bodies.map(({ body }) => body), [1]);
          return bodies[0]!.values[0]!;
        };
        const start = mode === "unnamed start" ? value : 0;
        near(read(first.pieces, 0), start, TRIAL_SETTING.tolerance.angle, "declared start or first key");
        near(read(movement.pieces, 0), start, TRIAL_SETTING.tolerance.angle, "played start");
        near(read(first.pieces, 0.3), value, TRIAL_SETTING.tolerance.angle, "base after the ramp");
        near(read(movement.pieces, 0.6), value, TRIAL_SETTING.tolerance.angle, "angle at contact");
        if (delayed) assert.deepEqual(plans.filter((one) => one.body === 1 && one.freedom === 0)
          .flatMap(({ meets }) => meets.map(({ time }) => time.begin)), [0.35]);
        near(read(movement.pieces, 0.3), mode === "own" ? 0 : value, TRIAL_SETTING.tolerance.angle, "angle after the ramp");
      });
    });

for (const mode of ["independent", "shared", "stronger"] as const)
  test(`explicit approaches of the same rank preserve timing or report a conflict across permutations (${mode})`, (): void => {
    const goals = ["early", "late"].map((id, index) => ({
      ...goalOnValue({
        id, at: atMoment("met"), body: "arm", of: index === 1 && mode === "independent" ? "h1" : "h0",
        axis: "turn", value: 40, spread: 0,
      }),
      approach: { from: atMoment(id === "early" ? "begin" : "middle") },
      rank: index === 1 && mode === "stronger" ? 10 : 20,
    }));
    const stage = (reverse: boolean): IAutoMovieStaging => ({
      ...TRIAL_SETTING, id: "shared-time", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["x", "y"], 1, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("middle", 0.5), momentAt("met", 1), momentAt("end", 2),
        ...(reverse ? [...goals].reverse() : goals),
      ],
    });
    const timing = (timed: ITimed) => {
      const first = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
      const { plans, movement } = leadTargets(timed, first, 0);
      const begin = plans.find(({ freedom }) => freedom === 0)!.meets[0]!.time.begin;
      const pose = acceptStaged(readPose({
        passes: timed.passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second: 0.5, side: "right",
      }));
      return { begin, angle: pose.bodies[0]!.values[0]! };
    };
    const plan = (reverse: boolean) => {
      const staging = stage(reverse);
      if (mode !== "shared") return withTimed(staging, timing);
      // A tie with unlike timings is explicitly a conflict. Its fallback
      // follows the first statement and must name both contenders.
      const passes = bindPasses();
      const result = readDeclaration({ passes, staging, rig: () => assert.fail("the rig is in place") });
      assert.equal(result.success, false);
      assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [["conflict", ["statements", 5, "approach"]]]);
      assert.match(result.errors[0]!.reason, reverse ? /"late" and "early"/ : /"early" and "late"/);
      assert.ok(result.value);
      return timing(acceptStaged(setTimes({
        passes, ...result.value, ways: [], state: { durations: [], limits: new Map(), wanted: [] },
      })));
    };
    const forward = plan(false);
    const reversed = plan(true);
    assert.equal(forward.begin, mode === "stronger" ? 0.5 : 0);
    if (mode === "shared") {
      assert.equal(reversed.begin, 0.5);
      assert.ok(forward.angle > reversed.angle);
    } else assert.deepEqual(reversed, forward);
  });

test("a begin at an earlier wish overlaps the coordinates of that wish alone, by the stated share", () => {
  // The first wish asks h0 at 1 s. The second one asks both coordinates at 2 s and begins at `from`.
  const plan = (from: string | null, overlap: number | null) => withTimed({
    ...TRIAL_SETTING, id: "chained", end: atMoment("end"),
    bodies: [placeBody("crane", createReachRig("crane", ["x", "y"], 1, 0), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("middle", 0.5), momentAt("first", 1), momentAt("second", 2), momentAt("end", 3),
      goalOnValue({ id: "one", at: atMoment("first"), body: "crane", of: "h0", axis: "turn", value: 20, spread: 0 }),
      ...["h0", "h1"].map((of) => ({
        ...goalOnValue({ id: `two-${of}`, at: atMoment("second"), body: "crane", of, axis: "turn", value: 50, spread: 0 }),
        approach: { ...(from === null ? {} : { from: atMoment(from) }), ...(overlap === null ? {} : { overlap }) },
      })),
    ],
  }, (timed) => {
    const first = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
    const { plans, targets, movement } = leadTargets(timed, first, 0);
    for (const [second, value] of [[1, 20], [2, 50]] as const)
      near(acceptStaged(readPose({
        passes: timed.passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side: "left",
      })).bodies[0]!.values[0]!, value, TRIAL_SETTING.tolerance.angle, `h0 at ${second}`);
    return [0, 1].map((freedom) => {
      const { time, isBeginStated } = plans.find((one) => one.freedom === freedom)!
        .meets.find(({ target }) => targets[target]!.second === 2)!;
      return [time.begin, isBeginStated];
    });
  });
  assert.deepEqual(plan("first", 0.25), [[0.75, false], [1, true]]);
  assert.deepEqual(plan("first", 0), [[1, true], [1, true]]);
  // A begin alone cuts nothing short.
  assert.deepEqual(plan("first", null), [[1, true], [1, true]]);
  // The earlier wish is not met at this begin, so no coordinate overlaps it.
  assert.deepEqual(plan("middle", 0.25), [[0.5, true], [0.5, true]]);
  // Without a begin each coordinate finds its own.
  assert.deepEqual(plan(null, 0.25), [[0.75, false], [0, false]]);
  assert.deepEqual(plan(null, null), [[0.8, false], [0, false]]);
});

test("only a new base of the approached coordinate can take it over by a ramp", (): void => {
  const coordinate = { body: "arm", of: "h0", axis: "turn" };
  const key = (at: string, value: number, of: string = "h0") => ({
    at: atMoment(at), values: [{ of, axis: "turn", value, rate: 0 }],
  });
  for (const mode of ["continuing", "new", "ramped", "unrelated"]) {
    const continues: boolean = mode === "continuing";
    const ramped: boolean = mode === "ramped";
    withTimed({
      ...TRIAL_SETTING, id: "return-to-base", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["x", "y"], 1, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("reach", 1), momentAt("end", 2),
        baseOf("bend", "arm", spanOf(atMoment(continues ? "begin" : "reach")), [
          ...(continues ? [key("begin", 0)] : []), key("reach", 60), key("end", 0),
        ], { ramp: ramped ? 0.25 : 0 }),
        ...(mode === "unrelated" ? [
          baseOf("turn", "arm", spanOf(atMoment("reach")), [
            key("reach", 0, "h1"), key("end", 5, "h1"),
          ], { ramp: 0.25 }),
        ] : []),
        {
          ...goalOnValue({ id: "reachGoal", at: atMoment("reach"), ...coordinate, value: 40, spread: 0 }),
          approach: { from: atMoment("begin"), own: [{ coordinate, later: 0.25 }] },
        },
      ],
    }, (timed) => {
      const first = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
      const findings: IPasses.IFinding[] = [];
      const passes: IPasses = { ...timed.passes, tell: (finding) => findings.push(finding) };
      const { movement } = leadTargets({ ...timed, passes }, first, 0);
      assert.equal(findings.length, continues || ramped ? 0 : 1, mode);
      if (findings.length > 0) assert.match(findings[0]!.reason, /h0\.turn.*40 at 1 s.*60/);
      const at = (second: number, side: "left" | "right") => acceptStaged(readPose({
        passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side,
      })).bodies[0]!;
      for (const side of ["left", "right"] as const) {
        const pose = at(1, side);
        near(pose.values[0]!, 40, 1e-9, `${mode} value on the ${side}`);
        near(pose.rates![0]!, 0, 1e-9, `${mode} rate on the ${side}`);
      }
      // Halfway back, half the correction remains unless its own ramp has ended.
      near(at(1.5, "right").values[0]!, ramped ? 30 : 20, 1e-9, mode);
      near(at(2, "left").values[0]!, 0, 1e-9, mode);
    });
  }
});
