import { assert, test } from "../../../../../test/src/support/unit";
import { reuseCordGridBucket } from "./reuseCordGridBucket";

test("creates and pools a bucket only when the pass needs one more", () => {
  const pool: number[][] = [];
  const first: number[] = reuseCordGridBucket(pool, 0);
  const second: number[] = reuseCordGridBucket(pool, 1);
  assert.deepEqual(pool, [first, second]);
  assert.notEqual(first, second);
});

test("returns the pooled bucket emptied on its first take of a later pass", () => {
  const pool: number[][] = [];
  reuseCordGridBucket(pool, 0).push(3, 4);
  const reused: number[] = reuseCordGridBucket(pool, 0);
  assert.equal(reused, pool[0]);
  assert.deepEqual(reused, []);
  assert.equal(pool.length, 1);
});
