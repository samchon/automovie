import assert from "node:assert/strict";
import { test } from "vitest";

import { playSupport } from "../test/support/playSupport";
import { stageSquat } from "../test/support/stageSquat";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";

const when = playSupport.when;
const key = (time: number, hip: number, knee: number, stop: boolean) => ({
  at: when(time),
  values: ["left", "right"].flatMap((side) => ([["Thigh", -hip], ["Shank", knee], ["Foot", 0]] as const)
    .map(([name, value]) => ({ of: side + name, axis: "x" as const, value, ...(stop ? { rate: 0 } : {}) }))),
});
const soles = () => (["left", "right"] as const).map((side) =>
  meetAt(`${side}2`, spanOf(when(2), when(6)), offsetFrom(onBody("floor", "face"), { x: side === "left" ? 0.125 : -0.125, y: 0, z: 0 }), onBody("pair", `${side}Sole`)));
const seat = (): playSupport.IProps => ({
  times: [3, 4, 5],
  statements: [
    ...soles(),
    { type: "keys", id: "angles", body: "pair", pace: { type: "keyed" }, keys: [key(2, 0, 0, false), key(3, 90, 90, false), key(4, 90, 90, false), key(5, 0, 0, false), key(6, 0, 0, false)] },
    goalOnPlace("lower", when(3), onBody("pair"), { x: 0, y: 0.625, z: -0.375 }),
    meetAt("pivot", spanOf(when(3), when(4)), offsetFrom({ type: "world" }, { x: 0, y: 0.5, z: -0.375 }), onBody("pair", "seat"), { hold: { turnX: { type: "open" } } }),
    { ...goalOnPlace("return", when(5), onBody("pair"), { x: 0, y: 1, z: 0 }), approach: { from: when(4) } },
  ],
});

test.each([
  ["squat", stageSquat, 134, 171],
  ["held seat", seat, 92, 117],
] as const)("counts all pose solves and search rounds of a %s", (_, stage, calls, rounds): void => {
  const events = {
    "solve-in": 0, "solve-out": 0, "check-in": 0, "check-out": 0,
    "solve-context": 0, "solved-context": 0, "checked-context": 0, "rate-links": 0, rounds: 0,
  };
  const { attempts, solves, failed, calls: services, checked, at, findings, motion } = playSupport(stage(), (kind, value) => {
    ++events[kind];
    assert.ok(value && typeof value === "object" && "unit" in value && typeof value.unit === "string");
    if (kind === "solve-context") assert.ok("statements" in value && Array.isArray(value.statements));
    if (kind === "solved-context") assert.ok("limits" in value && "stopped" in value && "eased" in value && "yields" in value);
    if (kind === "rate-links") assert.ok("freeRates" in value && "rateTies" in value);
    if (kind === "checked-context") assert.ok("untested" in value && "spans" in value && "violations" in value);
    if (kind === "rounds") assert.ok("rounds" in value);
    if (kind === "check-out" && "success" in value && value.success) {
      assert.ok("score" in value && Array.isArray(value.score));
      assert.ok("momentum" in value && Array.isArray(value.momentum));
      assert.ok("clearance" in value && Array.isArray(value.clearance));
    }
  });
  const count = solves.reduce((sum, { solved }) => sum + solved.rounds, 0);
  const detail = JSON.stringify({ services, failed, rounds: count, misses: checked.violations });
  assert.equal(services.solvePose, attempts.length, detail);
  assert.deepEqual(events, {
    "solve-in": attempts.length, "solve-out": attempts.length,
    "check-in": services.checkBase, "check-out": services.checkBase,
    "solve-context": attempts.length, "solved-context": attempts.length,
    "checked-context": services.checkBase, "rate-links": attempts.length, rounds: 1,
  }, detail);
  assert.ok(services.checkBase > 0 && services.orderSolve > 0 && services.joinPoses > 0, detail);
  assert.deepEqual(failed, [], detail);
  assert.deepEqual(attempts.map(({ unit }) => unit), solves.map(({ unit }) => unit), detail);
  assert.ok(solves.length > 0 && attempts.length <= calls && count > 0 && count <= rounds, detail);
  assert.deepEqual(findings, []);
  // The historical squat and seat use conflicting keys. Both must actually
  // descend under load and rise again while the stronger contacts stand.
  assert.ok(at(3)("pelvis").at.position.y < 0.8, detail);
  assert.ok(Math.abs(at(5)("pelvis").at.position.y - 1) <= 0.001, detail);
  for (const side of ["left", "right"])
    assert.ok(motion.relations.some(({ statement, interval }) =>
      statement.path.at(-1) === side + "2" && interval.start === 2 && interval.end === 6), detail);
  assert.deepEqual(checked.violations.filter(({ of }) =>
    of.type === "statement" && ["left2", "right2", "pivot"].includes(String(of.statement.path.at(-1)))), []);
  for (const second of [2, 3, 4, 5, 6])
    for (const sign of [-1, 1]) {
      const { x, y, z } = at(second, second === 6 ? "left" : "right")(sign === 1 ? "leftSole" : "rightSole").at.position;
      const dx = x - sign * 0.125;
      assert.ok(dx * dx + y * y + z * z <= 0.001 * 0.001, `${detail} ${second} s: ${x} ${y} ${z}`);
    }
});
