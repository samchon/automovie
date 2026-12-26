import type { IAutoMovieRigidTransform } from "@automovie/interface";
import {
  AutoMoviePhysicsClearance,
  AutoMoviePhysicsClearancePreparing,
  type AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { nearestPairs } from "./nearestPairs";
import { seenSeconds } from "./seenSeconds";

test("nearest pairs retain all tied witnesses in order under changing translations and independent turns", (): void => {
  for (const n of [32, 64]) {
    const links = Array.from({ length: 2 * n }, (_, i): AutoMoviePhysicsClearancePreparing.ILink => ({
      parent: -1, line: null,
      solids: [{
        id: `solid-${i}`, material: "steel", kind: "box",
        halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
        transform: {
          position: { x: 0, y: (i % n) * 0.25, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      }],
    }));
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(prepared.success);
    const pairs: AutoMoviePhysicsClearanceProof.IPair[] = [];
    for (let a = 0; a < n; ++a)
      for (let b = n; b < 2 * n; ++b)
        pairs.push({ type: "apart", a, b, gap: 0 });
    const choose = nearestPairs(prepared.value, pairs);
    const read = AutoMoviePhysicsClearance.prepare({ bodies: prepared.value, pairs });
    const check = (second: number, turn: boolean): number => {
      const placed = links.map((_, i): IAutoMovieRigidTransform => ({
        position: {
          x: i < n ? 0.5 * second : turn ? 0.0625 : 1 + 1.5 * second,
          y: (i % n) * 0.25 + (turn && i >= n ? 1.5 : 0), z: 0,
        },
        rotation: turn && i >= n
          ? { x: 0, y: 0, z: 1, w: 0 }
          : { x: 0, y: 0, z: 0, w: 1 },
      }));
      const places = Float64Array.from(placed.flatMap(({ position: p, rotation: q }) =>
        [p.x, p.y, p.z, q.x, q.y, q.z, q.w]));
      const selected = choose(placed);
      const all = read(places);
      const kept = read(places, undefined, selected);
      assert.ok(all.success && kept.success);
      const closest = Math.min(...all.value.map(({ distance }) => distance));
      assert.deepEqual(
        kept.value.filter(({ distance }) => distance === closest),
        all.value.filter(({ distance }) => distance === closest),
      );
      assert.deepEqual(kept.value, selected?.map((i) => all.value[i]!) ?? all.value);
      return kept.value.length;
    };
    const seconds = seenSeconds({ start: 0, end: 1 }, []);
    const total = seconds.reduce((sum, second) => sum + check(second, false), 0);
    console.info({ linksPerBody: n, samples: seconds.length, exhaustive: seconds.length * pairs.length, selected: total });
    // At most four rows on each side of a box can be within the full span's two metres,
    // plus the pairs that validate the first row and the first column.
    assert.ok(total <= 11 * n * seconds.length, `${n} links needed ${total} pairs`);
    check(0, true);
    check(0.125, true);
    check(1, true);
    check(0, false);
  }
});

test("world witness rounding preserves a nearest pair beyond the local upper bound", (): void => {
  const offset = 18_014_398_509_481_984;
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const skew = { x: 0, y: 0, z: 0.6, w: 0.8 };
  // The skew rotates the local X axis onto (0.28, 0.96, 0). Its translation cancels the rotation.
  for (const local of [0, offset]) {
    const links = [0.1, 1.5, 0.1, 1].map((radius, i): AutoMoviePhysicsClearancePreparing.ILink => ({
      parent: -1, line: null,
      solids: [{
        id: `sphere-${i}`, material: "steel", kind: "sphere", radius,
        transform: { position: { x: i % 2 === 1 ? local : 0, y: 0, z: 0 }, rotation: identity },
      }],
    }));
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(bodies.success);
    const pairs = [0, 1].flatMap((a) => [2, 3].map((b) => ({
      type: "apart" as const, a, b, gap: 0,
    })));
    // At this binade the spacing of world positions is four metres.
    const frames = [0, offset, 1, offset + 4].map((x, i) => ({
      position: i % 2 === 1 && local !== 0
        ? { x: x - offset - 0.28 * local, y: -0.96 * local, z: 0 }
        : { x, y: 0, z: 0 },
      rotation: i % 2 === 1 && local !== 0 ? skew : identity,
    }));
    const choose = nearestPairs(bodies.value, pairs);
    const read = AutoMoviePhysicsClearance.prepare({ bodies: bodies.value, pairs });
    const places = Float64Array.from(frames.flatMap(({ position: p, rotation: q }) => [p.x, p.y, p.z, q.x, q.y, q.z, q.w]));
    const full = read(places);
    const selected = read(places, undefined, choose(frames));
    assert.ok(full.success && selected.success);
    const least = Math.min(...full.value.map(({ distance }) => distance));
    assert.deepEqual(
      selected.value.filter(({ distance }) => distance === least),
      full.value.filter(({ distance }) => distance === least),
    );
  }
});
