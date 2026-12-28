import assert from "node:assert/strict";
import { test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { playActs } from "../../../internal/test/staging/playActs";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import type { IStagedCase } from "./IStagedCase";
import { apparatusCases } from "./apparatusCases";
import { cannonCases } from "./cannonCases";
import { outdoorCases } from "./outdoorCases";
import { selfCases } from "./selfCases";

useStageCompiler();

/** Isolate the authored keys on their own model, with seconds counted from the act's begin. */
function keyedMotion(cases: readonly IStagedCase[], name: string, act: string, path: string) {
  const row = cases.find((one) => one.name === name);
  assert.ok(row);
  const stage = row.stage("f-average");
  const group = stage.statements.find(({ id }) => id === act);
  assert.ok(group?.type === "group");
  const keys = findStatement(group, path, "keys");
  const seconds = secondsOf(group);
  const body = stage.bodies.find(({ id }) => id === keys.body);
  assert.ok(body);
  const play = playActs({
    bodies: [{
      ...body, fixed: true,
      start: body.start ?? { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    }],
    declarations: stage.declarations ?? [],
    statements: [{ ...keys, keys: keys.keys.map((key) => ({
      ...key, at: { ...STAGE_START, offset: seconds(key.at) },
    })) }],
  });
  const rig = play.motion.bodies[0]!.rig;
  const axis = (name: string, direction?: string) => {
    const control = rig.rig.controls?.[name];
    const index = rig.coordinates.findIndex(({ of, axis }) =>
      of === (control?.target ?? name) && axis === (control?.axisId ?? direction ?? axis));
    assert.ok(index >= 0, name);
    return index;
  };
  const rates = (second: number) => {
    const sample = play.reader.read({ second, rates: true }).bodies[0];
    assert.ok(sample?.type === "present" && sample.rates);
    return sample.rates;
  };
  return { axis, rates, count: keys.keys.length, value: (name: string, second: number, axis?: string) => play.value(body.id, name, second, axis) };
}

test("the rope passes twice through its lowest point without stopping", () => {
  const rope = keyedMotion(apparatusCases(), "rope-swing-and-land", "rope goes", "way/keys0");
  const swing = rope.axis("swing");
  for (const [second, sign] of [[2.05, -1], [2.53, -1], [3.95, 1]] as const) {
    assertNear(rope.value("swing", second), second === 2.53 ? -25 : 0, "swing", 0.01);
    assert.ok(sign * rope.rates(second)[swing]! > 0, `swing stopped at ${second}`);
  }
  assertNear(rope.rates(3)[swing]!, 0, "turning point", 0.001);
});

test("the reel winds past half a turn and stops while the rod twitches", () => {
  const reel = keyedMotion(outdoorCases(), "outdoor-reel", "winds", "way/drives");
  const crank = reel.axis("crank");
  assertNear(reel.value("crank", 1.1), 180, "half turn", 0.01);
  assert.ok(reel.rates(1.1)[crank]! > 0, "stopped at half a turn");
  for (const second of [2.1, 2.35, 2.75]) {
    assertNear(reel.value("crank", second), 540, "pause", 0.01);
    assertNear(reel.rates(second)[crank]!, 0, "paused speed", 0.001);
  }
  assertNear(reel.value("crank", 3.95), 1260, "two further turns", 0.01);
});

test("the recoil and both wheels slow uniformly to rest from two keys", () => {
  const gun = keyedMotion(cannonCases(), "cannon-pull-lanyard", "gun rolls back", "way/plays");
  const radius = 57 * 0.0254 / 2;
  const duration = 0.9;
  for (const second of [0, 0.15, 0.3, 0.45, 0.675, duration]) {
    const t = second / duration;
    const rates = gun.rates(second);
    for (const name of ["recoil", "leftSpin", "rightSpin"]) {
      const distance = name === "recoil" ? 1.6 : -1.6 / radius * (180 / Math.PI);
      assertNear(gun.value(name, second), distance * t * (2 - t), name + " at " + second, 1e-5);
      assertNear(rates[gun.axis(name)]!, 2 * distance * (1 - t) / duration, name + " speed at " + second, 1e-5);
    }
  }
  assert.equal(gun.count, 2);
});

test("the neck rolls twice through both sides without a pause", () => {
  const neck = keyedMotion(selfCases(), "self-neck-roll", "rolls", "way/plays");
  const flexion = neck.axis("neck", "flexion");
  const abduction = neck.axis("neck", "abduction");
  for (let step = 1; step < 24; ++step) {
    const second = 0.4 + step / 10;
    const rates = neck.rates(second);
    assert.ok(Math.hypot(rates[flexion]!, rates[abduction]!) > 0, `rest at ${second}`);
  }
  for (const second of [0.8, 1.2, 2, 2.4]) {
    assertNear(neck.value("neck", second, "flexion"), -8, "tilt", 0.01);
    assertNear(neck.value("neck", second, "abduction"), second === 0.8 || second === 2 ? -12 : 12, "side", 0.01);
  }
});
