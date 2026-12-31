import { readEveryOrder } from "@automovie/config";
import type { IAutoMovieMotionInterval } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import type { IPasses } from "../leg-solving/IPasses";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { bindChecks } from "./bindChecks";

const WHOLE: IAutoMovieMotionInterval = { start: 0, end: 2 };

/** An arm of 1 m that shall stand upright after a second, and a movement of it for each angle to which it leans, degrees. */
function lean(...angles: readonly number[]): readonly AutoMovieKinematicsBaseChecking.IProps[] {
  const { staging, schedule, reads } = timeStaging({
    ...TRIAL_SETTING, id: "arm", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 0.5, 0), undefined, true)],
    statements: [
      momentAt("start", 0), momentAt("off", 1), momentAt("end", 2),
      goalOnPlace("upright", atMoment("off"), onBody("arm", "tip"), { x: 0, y: 0, z: 1 }),
    ],
  });
  return angles.map((angle) => ({
    staging, schedule, reads, masses: [], clearances: [], wanted: [], interval: WHOLE, last: null,
    pieces: [{
      body: 0, interval: WHOLE, holder: -1, still: new Float64Array(2),
      place: standCurve("place", [0, 0, 0], WHOLE), attitude: standCurve("attitude", [0, 0, 0, 1], WHOLE),
      coordinates: [lineCurve("scalar", 0, 2, [0], [angle]), null],
    }],
  }));
}

const check: IPasses["checkBase"] = (_unit, props) => AutoMovieKinematicsBaseChecking.check(props);

test("what is asked of a staging is listed once for all looks, until a statement, a read or a second changes", (): void => {
  const lists: AutoMovieKinematicsBaseChecking.IProps["prepared"][] = [];
  const bound = bindChecks({
    checkBase: (unit, props) => {
      lists.push(props.prepared);
      return check(unit, props);
    },
  });
  const looks: readonly AutoMovieKinematicsBaseChecking.IProps[] = lean(0, 10, 400);
  for (const look of looks) {
    bound.checkBase("arm", look);
    bound.checkBase("arm", { ...look, staging: { ...look.staging } });
  }
  assert.equal(lists.length, 6);
  assert.ok(lists[0]);
  assert.equal(new Set(lists).size, 1);

  const [first] = looks;
  const { reads, schedule, staging } = first!;
  bound.checkBase("arm", { ...first!, staging: { ...staging, statements: [...staging.statements] } });
  bound.checkBase("arm", { ...first!, schedule: { ...schedule } });
  bound.checkBase("arm", { ...first!, reads: { ...reads } });
  assert.equal(new Set(lists).size, 4);

  const own = AutoMovieKinematicsBaseChecking.prepare(first!);
  bound.checkBase("arm", { ...first!, prepared: own });
  assert.equal(lists.at(-1), own);
});

test("independent wanted edit changes the prepared checks when loose selection or settling changes", () => {
  const [input] = lean(10);
  const entries: AutoMovieKinematicsBaseChecking.IPrepared[] = [];
  const bound = bindChecks({
    checkBase: (unit, props) => {
      entries.push(props.prepared!);
      return check(unit, props);
    },
  });
  const { staging } = input!;
  const body = staging.bodies[0]!;
  const selected = { ...body, simulates: [] };
  const settled = { ...selected, settles: true };
  for (const version of [body, { ...body }, selected, settled, { ...settled }, body]) {
    const props = { ...input!, staging: { ...staging, bodies: [version] } };
    assert.deepEqual(bound.checkBase("arm", props), check("arm", props));
  }
  assert.equal(entries[0], entries[1]);
  assert.notEqual(entries[1], entries[2]);
  assert.notEqual(entries[2], entries[3]);
  assert.equal(entries[3], entries[4]);
  assert.notEqual(entries[4], entries[5]);
});

test("independent wanted edit forgets a saved group after an incompatible look or an intervening staging", () => {
  const [input] = lean(10);
  assert.ok(input);
  const base = AutoMovieKinematicsBaseChecking.prepare(input);
  let rigs = 0;
  let statements = 0;
  const prepared: AutoMovieKinematicsBaseChecking.IPrepared = {
    ...base,
    parts: (props, rig, statement) => base.parts(props,
      (number) => { ++rigs; return rig(number); },
      (number) => { ++statements; return statement(number); }),
  };
  let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
  const look = (now: AutoMovieKinematicsBaseChecking.IProps, reuse: boolean) => {
    rigs = statements = 0;
    const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...now, prepared, last }));
    assert.deepEqual(checked, acceptStaged(AutoMovieKinematicsBaseChecking.check(now)));
    assert.deepEqual([rigs, statements], reuse ? [0, 0] : [now.staging.bodies.length, now.staging.statements.length]);
    last = { ...now, checked };
    return last;
  };
  look(input, false);
  for (const changed of [
    { ...input, reads: { ...input.reads } },
    { ...input, schedule: { ...input.schedule } },
    { ...input, staging: { ...input.staging } },
  ]) {
    const saved = look(input, true);
    look(changed, false);
    // Even a caller that presents the older answer cannot resurrect it.
    last = saved;
    look(input, false);
  }
  look(input, true);
});

test("a play finds beside each look the one of another play at its place, and at first also how that play ended", (): void => {
  const given: AutoMovieKinematicsBaseChecking.IProps["beside"][] = [];
  /** Look at three movements, two of them in one part of the play, each behind the one before it. */
  const play = (seen: ReturnType<typeof bindChecks>["looks"] | undefined, ...angles: readonly number[]): ReturnType<typeof bindChecks>["looks"] => {
    const bound = bindChecks({
      checkBase: (unit, props) => {
        given.push(props.beside);
        return check(unit, props);
      },
    }, seen);
    let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
    for (const [index, look] of lean(...angles).entries()) {
      if (index !== 1) bound.enter(index === 0 ? "swing" : "rest");
      last = { ...look, checked: acceptStaged(bound.checkBase("arm", { ...look, last })) };
    }
    return bound.looks;
  };
  const first = play(undefined, 0, 10, 20);
  assert.deepEqual(given.splice(0), [[], [], []]);
  assert.deepEqual([...first.keys()], ["swing/0", "swing/1", "rest/0"]);
  assert.equal(first.get("swing/0")!.before, null);
  assert.equal(first.get("rest/0")!.before, first.get("swing/1")!.checked.answers);

  const second = play(first, 0, 11, 20);
  const [start, middle, end] = [...first.values()];
  assert.deepEqual(given, [[start, end], [middle], [end]]);
  for (const place of ["swing/0", "rest/0"])
    for (const [index, one] of second.get(place)!.checked.answers.requirements.entries())
      assert.equal(one, first.get(place)!.checked.answers.requirements[index]);
  assert.deepEqual([...second.values()].map(({ checked }) => checked), [...play(undefined, 0, 11, 20).values()].map(({ checked }) => checked));
});

test("the order of the looks at one staging changes no answer, and neither does the list", (): void => {
  const looks: readonly AutoMovieKinematicsBaseChecking.IProps[] = lean(0, 10, 400);
  const { kept, fresh } = readEveryOrder(
    () => {
      const bound = bindChecks({ checkBase: check });
      return (look: AutoMovieKinematicsBaseChecking.IProps) => acceptStaged(bound.checkBase("arm", look));
    },
    looks,
  );
  assert.deepEqual(kept, fresh);
  const answers: readonly AutoMovieKinematicsBaseChecking.IChecked[] = fresh["forward"]!.map(([answer]) => answer!);
  assert.deepEqual(answers, looks.map((look) => acceptStaged(AutoMovieKinematicsBaseChecking.check(look))));
  // The arm that stands meets everything, and the tip of the others is not where it has to be.
  assert.deepEqual(answers.map(({ violations }) => violations.some(({ statement }) => statement >= 0)), [false, true, true]);
});
