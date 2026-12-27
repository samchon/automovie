import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createPersonRig } from "../test/trial/createPersonRig";
import type { IMovedFrame } from "./IMovedFrame";
import type { StatementAsk } from "./StatementAsk";
import { compareFrames } from "./compareFrames";
import { moveFrameColumns } from "./moveFrameColumns";
import { prepareGround } from "./prepareGround";
import { relativeColumns } from "./relativeColumns";
import { sweepScene } from "./sweepScene";

test("two heels keep both private paths and lose the exact same root", () => {
  const { staging, pose, seconds, unknowns } = stateBodies({
    bodies: [{ rig: createPersonRig(1.75, 70) }], statements: [],
  });
  const rig = staging.bodies[0]!.rig;
  const heel = (side: string) => ({
    type: "fixed" as const, body: 0, site: -1,
    link: rig.links.findIndex((one) => one.id === side + "Foot"),
    transform: { ...TRIAL_ORIGIN, position: { x: 0.1, y: -0.031, z: -0.08 } },
  });
  const a = heel("left");
  const b = heel("right");
  const ask: Extract<StatementAsk, { type: "hold" }> = {
    type: "hold", a, b, surfaces: null, tolerance: staging.staging.tolerance,
    directions: [null, null, null, null, null, null],
  };
  const ground = prepareGround({
    staging, second: 0, seconds, side: "right", bases: null, solids: null, moved: [], ways: [], kept: [],
  }, []);
  const knee = rig.coordinates.findIndex((one) => one.of === "leftKnee");
  const rates = new Float64Array(rig.coordinates.length);
  rates[knee] = 11;
  const body = { ...pose.bodies[0]!, rates, velocity: {
    linear: { x: 0.8, y: -1, z: -0.03 }, angular: { x: -11, y: 23, z: 37 },
  } };
  const read = (root: boolean) => {
    const scene = sweepScene({ ...ground, asks: new Map([[0, [ask]]]) }, { bodies: [body] }, [
      { body: 0, root, coordinates: unknowns[0]!.coordinates.filter((i) => root || i !== knee) },
    ]);
    const left = acceptStaged(moveFrameColumns(scene, a));
    const right = acceptStaged(moveFrameColumns(scene, b));
    return { left, right, seen: compareFrames(left, right, null), width: scene.width };
  };
  const { left, right, seen, width } = read(true);
  const path = relativeColumns(left, right);
  assert.ok(path);
  const dense = ({ columns, at, drifts }: IMovedFrame): IMovedFrame => ({ columns, at, drifts });
  const all = compareFrames(dense(left), dense(right), null);
  assert.deepEqual(seen.value, all.value);
  assert.ok(path.indices.length < width - 6);
  assert.ok(path.indices.every((i) => i >= 6 && i < width));
  for (const [axis, row] of seen.change.entries()) {
    assert.deepEqual(row.slice(0, 6), new Float64Array(6));
    assert.deepEqual(row.slice(6), all.change[axis]!.slice(6));
  }
  const held = read(false);
  const column = 6 + unknowns[0]!.coordinates.indexOf(knee);
  assert.ok(Math.abs(seen.change[3]![column]!) > 0.9);
  for (const [axis, row] of held.seen.change.entries())
    assert.ok(Math.abs(row[held.width]! - 11 * seen.change[axis]![column]!) < 1e-12);
  assert.equal(relativeColumns(dense(left), right), null);
  assert.ok(relativeColumns(left, read(true).right)!.indices.includes(0));

  const fixed = [{ body: 0, root: false, coordinates: unknowns[0]!.coordinates.filter((i) => i !== knee) }];
  const prepared = { ...ground, asks: new Map([[0, [ask]]]), paths: { unknowns: fixed, bodies: new Map() } };
  const next = (speed: number, open = fixed) => {
    const change = { ...body, rates: rates.map((v, i) => i === knee ? speed : v) };
    const scene = sweepScene(prepared, { bodies: [change] }, open);
    const first = acceptStaged(moveFrameColumns(scene, a));
    const second = acceptStaged(moveFrameColumns(scene, b));
    return { path: first.active, comparison: compareFrames(first, second, null) };
  };
  const start = next(11);
  const reverse = next(-11);
  assert.ok(start.path);
  assert.equal(start.path, reverse.path);
  assert.notEqual(next(11, [{ ...fixed[0]!, root: true }]).path, start.path);
  assert.deepEqual(start.comparison.change, held.seen.change);
  for (const [axis, row] of reverse.comparison.change.entries())
    assert.ok(Math.abs(row[held.width]! + 11 * seen.change[axis]![column]!) < 1e-12);
});

test("only the two private columns are read even with many common ancestors", () => {
  for (const n of [64, 128]) {
    const sweep = {};
    let reads = 0;
    const side = (own: number): IMovedFrame => ({
      at: TRIAL_ORIGIN,
      active: [...Array.from({ length: n }, (_, i) => i), own],
      chain: { sweep, moving: [], without: () => assert.fail("no drift") },
      columns: new Proxy(new Float64Array(6 * (n + 3)), {
        get(target, key) {
          if (key !== "length") ++reads;
          return Reflect.get(target, key, target);
        },
      }),
      drifts: true,
    });
    const seen = compareFrames(side(n), side(n + 1), null);
    assert.deepEqual(seen.active, [n, n + 1]);
    assert.equal(reads, 2 * 2 * 6);
    let visits = 0;
    const prescribed = (own: number): IMovedFrame => ({
      ...side(own),
      chain: {
        sweep,
        moving: new Proxy(Array.from({ length: n }, (_, i) => i), {
          get(target, key, receiver) {
            if (typeof key === "string" && key !== "length") ++visits;
            return Reflect.get(target, key, receiver);
          },
        }),
        without: () => assert.fail("all prescribed motion is shared"),
      },
    });
    assert.deepEqual(relativeColumns(prescribed(n), prescribed(n + 1))!.indices, [n, n + 1]);
    // Each left index advances once. Each right index is compared at
    // entry and equality, and all except the last advance once.
    assert.ok(visits > 0 && visits <= 4 * n);
  }
});
