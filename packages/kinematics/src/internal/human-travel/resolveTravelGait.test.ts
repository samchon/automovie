import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standWalker } from "../test/human-travel/standWalker";
import type { ITravelRequest } from "./ITravelRequest";
import { resolveTravelGait } from "./resolveTravelGait";

type Route = ITravelRequest["part"]["props"];

function resolve(route: Partial<Route>, mood?: ITravelRequest["mood"]) {
  const resolved = resolveTravelGait({ stance: standWalker(), mood,
    part: { type: "travel", props: { start: "start", end: "end", target: { type: "root" }, ...route } } });
  assert.ok(resolved.success, resolved.success ? "" : resolved.errors[0]!.reason);
  return resolved.value;
}

test("a pace gives the Froude number and the swing, and a style overrides it field by field", () => {
  assert.equal(resolve({}).gait.froude, 0.25);
  assert.ok(nclose(resolve({ pace: { speed: 1.5, hipHeight: 0.9 } }).gait.froude, 2.25 / (9.80665 * 0.9), 1e-12));
  const run = resolve({ pace: { froude: 1.3, duty: 0.35 } });
  assert.ok(run.runs && nclose(run.gait.swing, 1.3, 1e-12));
  const styled = resolve({ pace: { froude: 0.5 }, gait: { swing: 0.7, bob: { mean: -0.25, amplitude: 0.02 } } });
  assert.deepEqual([styled.runs, styled.gait.froude, styled.gait.swing], [false, 0.5, 0.7]);
  assert.ok(nclose(styled.carriage.rise, -0.225, 1e-12) && nclose(styled.carriage.bob, 0.018, 1e-12));
});

test("a load slows the walk by the line between two measured loads and the last one beyond them", () => {
  const speeds = [{ share: 0, speed: 1.2 }, { share: 0.2, speed: 1.08 }, { share: 0.4, speed: 0.9 }];
  for (const [share, ratio] of [[0, 1], [0.1, 0.95], [0.2, 0.9], [0.3, 0.825], [0.4, 0.75], [0.9, 0.75]] as const)
    assert.ok(nclose(resolve({ load: { share, speeds } }).gait.froude, 0.25 * ratio ** 2, 1e-12), `${share}`);
});

test("a mood fills only what the route leaves open", () => {
  const mood = { cadence: 0.8, stanceWidth: 1.5 };
  const open = resolve({}, mood);
  assert.ok(nclose(open.gait.stride!, 1.25, 1e-12) && nclose(open.gait.width!, 0.15, 1e-12));
  const stated = resolve({ stride: 0.9, gait: { width: 0.2 } }, mood);
  assert.deepEqual([stated.gait.stride, stated.gait.width], [0.9, 0.2]);
});

test("explicit steps leave the arms still unless the route swings them", () => {
  const steps = { lead: "left", length: 0.3, period: 0.5, swing: 0.8, lift: 0.04 } as const;
  const { lift, carriage } = resolve({ steps });
  assert.deepEqual([lift, carriage.shoulder], [0.04, 0]);
  assert.ok(nclose(resolve({ steps, armSwing: 0.8 }).carriage.shoulder, 12, 1e-12));
  assert.equal(resolve({}).carriage.shoulder, 15);
});
