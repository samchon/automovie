import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking as Checking } from "../../services/AutoMovieKinematicsBaseChecking";
import { standCurve } from "../curve-writing/standCurve";
import { sampleStatement } from "../least-work/sampleStatement";
import type { IMovement } from "../leg-solving/IMovement";
import { checkMovement } from "../leg-solving/checkMovement";
import { playSteps } from "../leg-solving/playSteps";
import { settleStep } from "../leg-solving/settleStep";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";

test("work across support corrections leaves independent frame answers alone", () => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "arms", end: atMoment("end"),
    bodies: ["first", "second"].map((id, index) =>
      placeBody(id, createReachRig(id, ["y", "y"], 0.5, 0), {
        place: { ...TRIAL_ORIGIN, position: { x: 2 * index, y: 0, z: 0 } },
      }, true)),
    statements: [
      momentAt("start", 0), momentAt("middle", 1), momentAt("end", 2),
      goalOnPlace("reach", atMoment("middle"), onBody("first", "tip"), { x: 0.5, y: 0, z: 0.5 }),
      goalOnPlace("stay", atMoment("middle"), onBody("second", "tip"), { x: 2, y: 0, z: 1 }),
    ],
  });
  const history: { props: Checking.IProps; checked: Checking.IChecked }[] = [];
  const visits: number[] = [];
  const goals = ["reach", "stay"].map((name) => {
    const number = timed.staging.statements.findIndex(({ address }) => address.path.at(-1) === name);
    assert.ok(number >= 0, name);
    return { name, number, key: `${number}//` };
  });
  // Even a look that forgot to ask a goal would have no violations or missing readings.
  const atMiddle = ({ answers }: Checking.IChecked, key: string): Checking.IAnswer => {
    const found = answers.requirements.filter(({ asked }) =>
      asked?.name === key || asked?.name.startsWith(`${key}#`));
    assert.deepEqual(found.map(({ asked }) => asked?.name), [key]);
    const one = found[0]!;
    assert.deepEqual(one.asked!.interval, { start: 1, end: 1 });
    assert.deepEqual(one.parts, [{ start: 1, end: 1, faults: [], missing: null }]);
    assert.deepEqual([one.violations, one.untested], [[], []]);
    return one;
  };
  const checkBase: typeof timed.passes.checkBase = (unit, props) => {
    const answer = timed.passes.checkBase(unit, props);
    const checked = acceptStaged(answer);
    const cold = acceptStaged(timed.passes.checkBase(unit, { ...props, last: null }));
    assert.deepEqual(checked, cold);
    const old = history.at(-1);
    if (old && old.props.staging === props.staging && old.props.schedule === props.schedule &&
        old.props.reads === props.reads) {
      assert.deepEqual(props.opened, old.props.opened);
      assert.deepEqual(props.loose, old.props.loose);
      assert.deepEqual(props.interval, old.props.interval);
      const warm = acceptStaged(timed.passes.checkBase(unit, {
        ...props, last: { ...old.props, checked: old.checked },
      }));
      assert.deepEqual(warm, cold);
      visits.push(goals.filter(({ key }) => {
        const one = atMiddle(warm, key);
        return one === atMiddle(old.checked, key) && one !== atMiddle(checked, key);
      }).length);
    }
    history.push({ props, checked });
    return answer;
  };
  const played = playSteps({ ...timed, passes: { ...timed.passes, checkBase } }, {
    durations: [], limits: new Map(), wanted: [], counts: new Map(),
  }, null);
  assert.equal(played.type, "played");
  assert.ok(visits.length > 0, `Checks: ${history.length}, steps: ${timed.steps.length}`);
  assert.ok(visits.every((count) => count === 0), JSON.stringify({ visits, steps: timed.steps.length }));
  // The second step can write a new curve even when its goal stays at rest.
  // Check the inputs of both goals independently of the reuse decision.
  const first = history[0]!;
  const second = history[1]!;
  for (const [body, { name, number, key }] of goals.entries()) {
    const previous = atMiddle(first.checked, key);
    const next = atMiddle(second.checked, key);
    const index = first.checked.answers.requirements.indexOf(previous);
    assert.ok(index >= 0, name);
    assert.equal(second.checked.answers.requirements[index], next);
    assert.deepEqual(atMiddle(played.checked, key), next);
    for (const { props } of [first, second]) {
      const sample = sampleStatement(props, { number, wanted: null, bounds: new Map(), rolled: null }, 1, "left");
      if (typeof sample === "string") assert.fail(sample);
      assert.deepEqual(sample.rows.map(({ part }) => part), ["x", "y", "z"]);
      const target = body === 0 ? [0.5, 0, 0.5] : [2, 0, 1];
      const error = AutoMovieGeometryMath.hypot(
        sample.rows[0]!.value - target[0]!,
        sample.rows[1]!.value - target[1]!,
        sample.rows[2]!.value - target[2]!,
      );
      assert.ok(error <= TRIAL_SETTING.tolerance.distance, `${name} missed by ${error} m`);
      assert.ok(sample.weight <= 1, name);
    }
    const before = first.props.pieces.filter((one) => one.body === body);
    const after = second.props.pieces.filter((one) => one.body === body);
    if (body === 0) {
      assert.deepEqual(before, after);
      assert.equal(next, previous);
    } else {
      assert.notDeepEqual(before, after);
      assert.notEqual(next, previous);
    }
  }
});

test("a carriage that sets off inside a corrected time is met at that second and leaves nothing to tell", () => {
  /** Drive an arm whose tip stays in the world, and count its solves with or without the bends of its way. */
  const drive = (
    keys: readonly (readonly [string, number])[],
    isBent: boolean,
    joints: readonly (readonly [string, number, number])[] = [],
  ) => {
    const during = spanOf(atMoment("start"), atMoment("end"));
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "carriage", end: atMoment("end"), tolerance: { ...TRIAL_SETTING.tolerance, distance: 0.0005 },
      // Both links of 0.5 m reach a tip 0.7 m ahead with a bend of 45.573 degrees to each side. The arm
      // rests with its second hinge bent to the same side, so only one of both ways to the tip is near.
      bodies: [placeBody("carriage", createReachRig("carriage", ["y", "y"], 0.5, 45), {
        place: TRIAL_ORIGIN,
        values: [{ of: "h0", axis: "turn", value: -45.573 }, { of: "h1", axis: "turn", value: 91.146 }],
      })],
      statements: [
        momentAt("start", 0), momentAt("off", 1.25), momentAt("end", 2),
        baseOf(
          "drives",
          "carriage",
          during,
          joints.map(([at, h0, h1]) => ({
            at: atMoment(at),
            values: [{ of: "h0", axis: "turn", value: h0 }, { of: "h1", axis: "turn", value: h1 }],
          })),
          {
            root: { in: TRIAL_WORLD, keys: keys.map(([at, x]) => ({ at: atMoment(at), place: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } } })) },
          },
        ),
        {
          type: "goal", id: "stays", when: during,
          aim: {
            type: "frame", in: offsetFrom(TRIAL_WORLD, { x: 0, y: 0, z: 0.7 }), frame: onBody("carriage", "tip"),
            hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          },
        },
      ],
    });
    const solved: number[] = [];
    const bends: Set<number> = new Set();
    const played = playSteps({
      ...timed, passes: {
        ...timed.passes,
        solvePose: (unit, asked) => {
          solved.push(asked.second);
          return timed.passes.solvePose(unit, asked);
        },
        checkBase: (unit, props) => {
          const looked = timed.passes.checkBase(unit, props);
          if (!looked.success) return looked;
          return {
            ...looked, value: {
              ...looked.value, spans: looked.value.spans.map(({ bends: own, ...span }) => {
                own?.forEach(({ second }) => bends.add(second));
                return isBent && own !== undefined ? { ...span, bends: own } : span;
              }),
            },
          };
        },
      },
    }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
    assert.ok(played.type === "played");
    return { bends: [...bends], solved, pieces: played.movement.pieces, missed: played.checked.violations.map(({ of, interval, worst, remains }) => [of, interval, worst, remains.value]) };
  };
  const late = [["start", 0], ["off", 0], ["end", 0.3]] as const;
  const bent = drive(late, true);
  const plain = drive(late, false);
  const detail: string = JSON.stringify([bent, plain].map(({ bends, solved, missed, pieces }) => ({
    bends, solves: solved.length, missed, knots: pieces.map(({ coordinates }) => coordinates.map((one) => one && [...one.times].map((second) => [second, evaluateStagedCurve(one, second)[0]]))),
  })));
  assert.ok(bent.bends.includes(1.25), detail);
  assert.deepEqual(bent.missed, [], detail);
  assert.ok(plain.missed.length > 0, detail);
  // Only the time with the bend is divided once more.
  assert.ok(bent.solved.length <= plain.solved.length + 1, detail);
  // An eased approach between two keys still has jerk bends that save solves and pieces.
  const smooth = [["start", 0], ["end", 0.3]] as const;
  const easedBent = drive(smooth, true);
  const easedPlain = drive(smooth, false);
  assert.deepEqual(easedBent.missed, []);
  assert.deepEqual(easedPlain.missed, []);
  assert.ok(easedBent.solved.length < easedPlain.solved.length);
  // One cubic from the first to the last second for both root and joints has no bend, and nothing changes there.
  const endH1: number = 2 * AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.acos(AutoMovieGeometryMath.hypot(0.3, 0.7)));
  const endH0: number = AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(-0.3, 0.7)) - endH1 / 2;
  const keyed = [["start", -45.573, 91.146], ["end", endH0, endH1]] as const;
  assert.deepEqual(drive(smooth, true, keyed), drive(smooth, false, keyed));
});

test("a step finds behind a look at another clock, load, partition or detached link what a first look finds", () => {
  const stage = (middle: number) => timeStaging({
    ...TRIAL_SETTING, id: "arm", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 0.5, 0), { place: TRIAL_ORIGIN }, true)],
    statements: [
      momentAt("start", 0), momentAt("middle", middle), momentAt("end", 2),
      goalOnPlace("stay", atMoment("middle"), onBody("arm", "tip"), { x: 0, y: 0, z: 1 }),
    ],
  });
  const timed = stage(1);
  const checks: Checking.IProps[] = [];
  const checkBase: typeof timed.passes.checkBase = (unit, props) => {
    checks.push(props);
    const answer = timed.passes.checkBase(unit, props);
    assert.deepEqual(answer, timed.passes.checkBase(unit, { ...props, last: null }));
    return answer;
  };
  const observed = { ...timed, passes: { ...timed.passes, checkBase } };
  const base: IMovement = { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] };
  const interval = { start: 0, end: 2 };
  const loaded: IMovement = {
    ...base, outside: {
      ...base.outside, bodies: [0], influences: {
        pushes: [],
        forces: [{ body: 0, statement: 0, force: standCurve("place", [0, 1, 0], interval), moment: null }],
      },
    },
  };
  const parted: IMovement = {
    ...base, pieces: base.pieces.map((one) => ({
      ...one, parted: [{
        link: 2, place: standCurve("place", [0, 0, 0.5], interval),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      }],
    })),
  };
  const split: IMovement = {
    ...base, pieces: base.pieces.flatMap((one) => [
      { ...one, interval: { start: 0, end: 1 } },
      { ...one, interval: { start: 1, end: 2 } },
    ]),
  };
  // The check above compares each answer behind the other look with that of a first one.
  for (const [before, after, old] of [
    [base, base, observed],
    [base, base, { ...observed, schedule: stage(1.5).schedule }],
    [base, loaded, observed], [loaded, base, observed],
    [base, parted, observed], [parted, base, observed],
    [base, split, observed], [split, base, observed],
  ] as const) {
    const look = acceptStaged(checkMovement(old, before, 0, null));
    checks.length = 0;
    const answer = acceptStaged(settleStep(observed, after, after, 0, [],
      () => ({ next: null, rounds: [] }), { timed: old, look }));
    assert.equal(answer.type, "settled");
    assert.ok(checks.length > 0);
    assert.equal(checks[0]!.last, look);
  }
});
