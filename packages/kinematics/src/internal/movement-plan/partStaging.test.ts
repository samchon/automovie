import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseChecking as Checking } from "../../services/AutoMovieKinematicsBaseChecking";
import { lineCurve } from "../curve-writing/lineCurve";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { partStaging } from "./partStaging";

test("two ordered roots share their readers, and clearance puts all four solids together", (): void => {
  const rig = createBlockRig({ id: "block", mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] });
  for (const clearance of [null, { margin: 0.01 }]) {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "groups", clearance, end: atMoment("end"),
      bodies: [
        placeBody("first", rig), placeBody("second", rig),
        placeBody("third", rig, { in: onBody("first") }), placeBody("fourth", rig, { in: onBody("second") }),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    });
    assert.deepEqual(partStaging(timed).filter(({ bodies }) => bodies.length).map(({ bodies }) => [...bodies]),
      clearance === null ? [[0, 2], [1, 3]] : [[0, 1, 2, 3]]);
  }
});

test("a changed arm prepares only its own checks and preserves the order and values of a fresh look", (): void => {
  const ids = ["one", "two", "three", "four"];
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "arms", end: atMoment("end"),
    bodies: ids.map((id) => placeBody(id, drawChain(id, [{ length: 1 }]), {}, true)),
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      ...ids.map((body) => goalOnValue({ body, id: body + "Goal", at: atMoment("end"), of: "joint-1", axis: "turn", value: 0, spread: 0 })),
    ],
  });
  const { staging, reads, schedule } = timed;
  const { pieces } = acceptStaged(layBase(timed));
  const first: Checking.IProps = {
    staging, reads, schedule, pieces, interval: { start: 0, end: 1 }, last: null,
    clearances: [], wanted: [], masses: [],
  };
  const base = Checking.prepare(first);
  const bodies: number[] = [];
  const statements: number[] = [];
  const prepared: Checking.IPrepared = {
    ...base, parts: (props, rig, statement) => base.parts(props,
      (body) => { bodies.push(body); return rig(body); },
      (number) => { statements.push(number); return statement(number); }),
  };
  const checked = acceptStaged(Checking.check({ ...first, prepared }));
  assert.deepEqual(bodies.splice(0), [0, 1, 2, 3]);
  assert.deepEqual(statements.splice(0), [0, 1, 2, 3, 4, 5]);
  const changed = { ...first, pieces: pieces.map((one) => one.body === 2
    ? { ...one, coordinates: [lineCurve("scalar", 0, 1, [0], [45])] } : one) };
  const next = acceptStaged(Checking.check({ ...changed, prepared, last: { ...first, checked } }));
  assert.deepEqual(next, acceptStaged(Checking.check(changed)));
  assert.ok(next.violations.some(({ statement }) => statement === 4));
  assert.deepEqual(bodies, [2]);
  assert.deepEqual(statements, [4]);
});
