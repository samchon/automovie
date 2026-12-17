import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreGravity } from "@automovie/core";

import { supportWalkEnvelope } from "./supportWalkEnvelope";
import { supportWalkHeights } from "./supportWalkHeights";
import { maximumSupportHeightExcess } from "../test/motions/maximumSupportHeightExcess";

test("a narrow rise between contact samples fails the continuous height check", () => {
  const span = 1 / 120;
  const base = { times: [0, span], degree: 5 as const, width: 3 as const };
  const level = Array<number>(18).fill(0);
  const hump = level.slice();
  // y = t(h - t), touching the load limit at both observations.
  hump[7] = span;
  hump[8] = -1;
  const excess = maximumSupportHeightExcess(
    { ...base, coefficients: hump }, { ...base, coefficients: level },
  );
  assert.ok(Math.abs(excess - span ** 2 / 4) < 1e-15);
});

test("The shared hip path stays under each limit and joins with equal velocities", () => {
  // The middle two supports switch abruptly. The high, redundant third
  // limit cannot force a detached arc, even on this uneven clock.
  const times = [0, 0.01, 0.011, 0.015, 0.04, 0.15, 0.2];
  const values = [0, -0.002, 0.01, -0.003, -0.006, -0.004, 0];
  const path = supportWalkHeights(times, (t) => values[times.indexOf(t)]!);
  const g = AutoMovieCoreGravity.STANDARD;
  assert.equal(path[0]!.start, 0);
  assert.ok(path.length > 1);
  for (const [i, arc] of path.entries()) {
    assert.ok(Math.abs(arc.acceleration) <= g);
    if (!i) continue;
    const prior = path[i - 1]!;
    const dt = arc.start - prior.start;
    assert.ok(dt > 0);
    assert.ok(Math.abs(prior.height + dt * (prior.speed + dt * prior.acceleration / 2) - arc.height) <= 1e-14);
    assert.ok(Math.abs(prior.speed + dt * prior.acceleration - arc.speed) <= 1e-14);
  }
  const reverse = path.slice().reverse();
  for (const [i, t] of times.entries()) {
    const arc = reverse.find((piece) => piece.start <= t)!;
    const dt = t - arc.start;
    assert.ok(arc.height + dt * (arc.speed + dt * arc.acceleration / 2) <= values[i]! + 1e-14);
  }
});

test("Flat spans stay flat, even between irregular carrier events", () => {
  // The pointwise parabolic interpolant rose by g h² / 16 between equal
  // limits. The displayed path must never play those auxiliary arcs.
  for (const times of [[0, 0.25], [0, 0.01, 0.011, 0.015, 0.04, 0.15, 0.2]]) {
    const arcs = supportWalkEnvelope([{
      times, width: 3, degree: 5,
      coefficients: times.slice(1).flatMap(() =>
        [0, 0, 0, 0, 0, 0, 0.74, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    }]);
    for (const arc of arcs) {
      assert.equal(arc.height, 0);
      assert.equal(arc.speed, 0);
      assert.equal(arc.acceleration, 0);
    }
  }
});

test("Interior minima constrain a shared course even when all endpoints coincide", () => {
  // The central dip is invisible at either key. At every time the smaller
  // of the two parabolas is the ceiling, including the start and finish.
  const paths = [0, -1, -0.5].map((scale) => ({
    times: [0, 1], width: 3 as const, degree: 5 as const,
    coefficients: [0, 0, 0, 0, 0, 0, 0, 0, scale, -2 * scale, scale, 0, 0, 0, 0, 0, 0, 0],
  }));
  const arcs = supportWalkEnvelope(paths);
  assert.deepEqual(arcs, supportWalkEnvelope(paths.slice().reverse()));
  assert.equal(arcs[0]!.height, 0);
  assert.equal(arcs[0]!.speed, 0);
  for (const [i, arc] of arcs.entries()) {
    const next = arcs[i + 1];
    const width = (next?.start ?? 1) - arc.start;
    assert.ok(Math.abs(arc.acceleration) <= AutoMovieCoreGravity.STANDARD + 1e-11);
    for (let j = 0; j <= 13; ++j) {
      const dt = width * j / 13;
      const t = arc.start + dt;
      const height = arc.height + dt * (arc.speed + arc.acceleration * dt / 2);
      assert.ok(height <= -((t * (1 - t)) ** 2) + 1e-14);
      if (j === 13 && next) {
        assert.ok(Math.abs(next.speed - arc.speed - width * arc.acceleration) <= 1e-12);
        assert.ok(Math.abs(next.height - height) <= 1e-14);
      }
    }
  }
});
