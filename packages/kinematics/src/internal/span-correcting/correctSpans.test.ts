import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking as Checking } from "../../services/AutoMovieKinematicsBaseChecking";
import { standCurve } from "../curve-writing/standCurve";
import type { IMovement } from "../leg-solving/IMovement";
import { checkMovement } from "../leg-solving/checkMovement";
import { playSteps } from "../leg-solving/playSteps";
import { settleStep } from "../leg-solving/settleStep";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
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
      visits.push(warm.answers.requirements.filter((one, i) =>
        one === old.checked.answers.requirements[i] && one !== checked.answers.requirements[i] &&
        one.holds.some(({ of }) => of.type === "statement")).length);
    }
    history.push({ props, checked });
    return answer;
  };
  const played = playSteps({ ...timed, passes: { ...timed.passes, checkBase } }, {
    durations: [], limits: new Map(), wanted: [], counts: new Map(),
  }, null);
  assert.equal(played.type, "played");
  assert.ok(played.checked.holds.some(({ of }) => of.type === "statement" && of.statement.path.at(-1) === "stay"));
  assert.ok(visits.length > 0, `Checks: ${history.length}, steps: ${timed.steps.length}`);
  assert.ok(visits.every((count) => count === 0), JSON.stringify({ visits, steps: timed.steps.length }));
  // The second step can write a new curve even when its goal stays at rest.
  // Check the inputs of both goals independently of the reuse decision.
  const first = history[0]!;
  const second = history[1]!;
  for (const [body, name] of ["reach", "stay"].entries()) {
    const index = first.checked.answers.requirements.findIndex((one) =>
      one.holds.some(({ of }) => of.type === "statement" && of.statement.path.at(-1) === name));
    assert.ok(index >= 0, name);
    const before = first.props.pieces.filter((one) => one.body === body);
    const after = second.props.pieces.filter((one) => one.body === body);
    const previous = first.checked.answers.requirements[index];
    const next = second.checked.answers.requirements[index];
    if (body === 0) {
      assert.deepEqual(before, after);
      assert.equal(next, previous);
    } else {
      assert.notDeepEqual(before, after);
      assert.notEqual(next, previous);
    }
  }
});

test("work across support corrections starts fresh after a clock, load or detached link changes", () => {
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
  for (const [before, after, old, reuse] of [
    [base, base, observed, true],
    [base, base, { ...observed, schedule: stage(1.5).schedule }, false],
    [base, loaded, observed, false], [loaded, base, observed, false],
    [base, parted, observed, false], [parted, base, observed, false],
    [base, split, observed, false], [split, base, observed, false],
  ] as const) {
    const look = acceptStaged(checkMovement(old, before, 0, null));
    checks.length = 0;
    const answer = acceptStaged(settleStep(observed, after, after, 0, [],
      () => ({ next: null, rounds: [] }), { timed: old, look }));
    assert.equal(answer.type, "settled");
    assert.ok(checks.length > 0);
    assert.equal(checks[0]!.last, reuse ? look : null);
  }
});
