import assert from "node:assert/strict";
import { test } from "vitest";

import { sweepScene } from "../statement-measuring/sweepScene";
import { askPose } from "../test/askPose";
import { prepareSolids } from "../test/prepareSolids";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../test/trial/createBlockRig";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

test.each([false, true])("a pose problem plans the link sweep once with added constraints %s", (added) => {
  const stated = stateBodies({
    bodies: ["a", "b", "c", "d"].map((id, index) => ({
      rig: createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
      fixed: index === 0,
      place: { ...TRIAL_ORIGIN, position: { x: index * 0.2, y: 0, z: 0 } },
    })),
    statements: [],
  });
  const solids = prepareSolids(stated.staging, [
    { a: ["a", "aBody"], b: ["b", "bBody"], gap: 0 },
    { a: ["b", "bBody"], b: ["a", "aBody"], gap: 0 },
  ]);
  let reads: number = 0;
  const pairs = solids.pairs.map(({ pair, ...source }) => ({
    ...source, pair: { ...pair, get a() { ++reads; return pair.a; } },
  }));
  const problem = stateProblem(askPose(stated, {
    solids: { ...solids, pairs },
    stays: added ? [{ body: 2, link: 0 }] : [],
    masses: added ? [{
      bodies: Int32Array.of(3), centre: [null, 0, null], velocity: null, edges: [], rank: 200,
    }] : [],
  }));
  const { ground, props: { part, near } } = problem;
  const preparation = reads;
  const reference = { ...ground, asks: new Map(ground.asks) };
  const moved = { bodies: near.bodies.map((one, i) => i === 1 ? {
    ...one, root: { ...one.root, position: { x: 0.3, y: 0, z: 0 } },
  } : one) };
  const results = [near, moved, { bodies: near.bodies.slice(1) }, near].map((pose) => {
    reads = 0;
    const scene = sweepScene(ground, pose, part.unknowns);
    const planned = reads;
    reads = 0;
    const fresh = sweepScene(reference, pose, part.unknowns);
    const traversed = reads;
    assert.deepEqual(scene.placing.links, fresh.placing.links);
    assert.deepEqual(scene.moves, fresh.moves);
    assert.equal(scene.moves.has(2), added);
    assert.equal(scene.placing.links[3] !== null, added);
    const original = readState({ ...problem, ground: reference }, pose);
    const repeated = readState(problem, pose);
    assert.deepEqual(repeated.findings, original.findings);
    assert.deepEqual(repeated.rows, original.rows);
    assert.deepEqual(repeated.misses, original.misses);
    return { planned, traversed };
  });
  const detail = JSON.stringify({ preparation, results });
  assert.ok(preparation > 0 && preparation <= solids.first.length * pairs.length, detail);
  assert.ok(results.every(({ planned, traversed }) => planned === 0 && traversed > 0), detail);
});
