import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISoftBodyCheckpoint } from "./ISoftBodyCheckpoint";
import type { ISoftBodyTethered } from "./ISoftBodyTethered";
import { saveSoftBodyCheckpoint } from "./saveSoftBodyCheckpoint";

type Buffers = Pick<
  ISoftBodyCheckpoint,
  "position" | "velocity" | "carried" | "inverseMass" | "free"
>;

/** Two particles' buffers, every value distinct from `base`. */
function buffers(base: number): Buffers {
  return {
    position: Float64Array.from([base, base + 1, base + 2, base + 3, base + 4, -0]),
    velocity: Float64Array.from([base + 5, 0, 0, 0, 0, base + 6]),
    carried: Float64Array.from([0, base + 7, 0, 0, base + 8, 0]),
    inverseMass: Float64Array.from([0, base + 9]),
    free: Uint8Array.from([base % 2, 1]),
  };
}

const tethered: ISoftBodyTethered = {
  root: Int32Array.from([-1, 0]),
  project: (): void => {},
};

test("copies the state at the first save, apart from the live buffers", () => {
  const live: Buffers = buffers(10);
  const saved: ISoftBodyCheckpoint = saveSoftBodyCheckpoint(
    undefined,
    live,
    new Set([1]),
    3,
    tethered,
  );
  live.position[0] = 99;
  live.free[1] = 0;
  assert.deepEqual(Array.from(saved.position), [10, 11, 12, 13, 14, -0]);
  assert.ok(Object.is(saved.position[5], -0));
  assert.deepEqual(Array.from(saved.free), [0, 1]);
  assert.deepEqual(saved.external, [1]);
  assert.equal(saved.contacts, 3);
  assert.equal(saved.tethered, tethered);
});

test("overwrites the one checkpoint in place at every later save", () => {
  // The work-count guard of #4691: a save after the first allocates no
  // buffer, so the checkpoint and each of its arrays keep their identity.
  const first: ISoftBodyCheckpoint = saveSoftBodyCheckpoint(
    undefined,
    buffers(10),
    new Set([0, 1]),
    3,
    tethered,
  );
  const arrays: unknown[] = [
    first.position,
    first.velocity,
    first.carried,
    first.inverseMass,
    first.free,
    first.external,
  ];
  const second: ISoftBodyCheckpoint = saveSoftBodyCheckpoint(
    first,
    buffers(21),
    new Set([1]),
    0,
    null,
  );
  assert.equal(second, first);
  for (const [at, array] of arrays.entries())
    assert.equal(
      [
        second.position,
        second.velocity,
        second.carried,
        second.inverseMass,
        second.free,
        second.external,
      ][at],
      array,
    );
  assert.deepEqual(Array.from(second.position), [21, 22, 23, 24, 25, -0]);
  assert.deepEqual(Array.from(second.inverseMass), [0, 30]);
  assert.deepEqual(Array.from(second.free), [1, 1]);
  assert.deepEqual(second.external, [1]);
  assert.equal(second.contacts, 0);
  assert.equal(second.tethered, null);
});
