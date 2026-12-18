import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreFilmTolerance, AutoMovieCoreGravity } from "@automovie/core";

import { crossingLimit } from "./crossingLimit";
import type { IDescent } from "./IDescent";
import { prepareDescent } from "./prepareDescent";

test("crosses the plane a drop below the launch, within the crossing bound", () => {
  for (const velocity of [
    { x: 4, y: 2, z: 0 },
    { x: -1, y: -3, z: 2 },
    { x: 0, y: 0, z: 0.5 },
  ]) {
    const launch = { position: { x: 0, y: 30, z: 0 }, velocity };
    const k: number = 0.004;
    const prepared: ReturnType<typeof prepareDescent> = prepareDescent(launch, k, 12);
    assert.ok(prepared.success);
    const descent: IDescent = prepared.value;
    assert.ok(descent.end > 0 && descent.end <= crossingLimit(launch, k, k, 12));
    assert.ok(
      Math.abs(descent.at(descent.end).position.y - 18) <= AutoMovieCoreFilmTolerance.REFINEMENT,
      `${velocity.x} ${velocity.y} ${velocity.z}`,
    );
    for (let i: number = 1; i < 10; ++i)
      assert.ok(descent.at((descent.end * i) / 10).position.y > 18, `${i}`);
  }
});

test("meets the plane by the drag-free closed form when no drag is given", () => {
  const g: number = AutoMovieCoreGravity.STANDARD;
  for (const w of [3, 0, -2]) {
    const launch = { position: { x: 1, y: 5, z: -1 }, velocity: { x: 2, y: w, z: 0.5 } };
    const prepared: ReturnType<typeof prepareDescent> = prepareDescent(launch, 0, 5);
    assert.ok(prepared.success);
    const descent: IDescent = prepared.value;
    assert.ok(descent.end <= crossingLimit(launch, 0, 0, 5), `${w}`);
    const landed = descent.at(descent.end);
    assert.ok(Math.abs(landed.position.y) < 1e-9, `${w}`);
    assert.ok(Math.abs(landed.position.x - (1 + 2 * descent.end)) < 1e-9, `${w}`);
    assert.ok(Math.abs(landed.velocity.y - (w - g * descent.end)) < 1e-9, `${w}`);
  }
  const level = prepareDescent(
    { position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 4, z: 0 } },
    0,
    0,
  );
  assert.ok(level.success);
  assert.ok(Math.abs(level.value.end - 8 / g) < 1e-12);
});

test("takes the vertical closed form for a purely vertical launch", () => {
  const k: number = 0.004;
  const prepared: ReturnType<typeof prepareDescent> = prepareDescent(
    { position: { x: 0, y: 30, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
    k,
    12,
  );
  assert.ok(prepared.success);
  const descent: IDescent = prepared.value;
  const s: number = Math.sqrt(AutoMovieCoreGravity.STANDARD * k);
  assert.ok(Math.abs(descent.end - Math.acosh(Math.exp(k * 12)) / s) < 1e-9);
});
