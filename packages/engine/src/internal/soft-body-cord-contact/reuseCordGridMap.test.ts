import { assert, test } from "../../../../../test/src/support/unit";
import { reuseCordGridMap } from "./reuseCordGridMap";

test("creates and pools a map only when the pass needs one more", () => {
  const pool: Map<number, string>[] = [];
  const first: Map<number, string> = reuseCordGridMap(pool, 0);
  const second: Map<number, string> = reuseCordGridMap(pool, 1);
  assert.equal(pool.length, 2);
  assert.equal(pool[0], first);
  assert.equal(pool[1], second);
  assert.notEqual(first, second);
});

test("returns the pooled map emptied on its first take of a later pass", () => {
  const pool: Map<number, string>[] = [];
  reuseCordGridMap(pool, 0).set(7, "stale");
  const reused: Map<number, string> = reuseCordGridMap(pool, 0);
  assert.equal(reused, pool[0]);
  assert.equal(reused.size, 0);
  assert.equal(pool.length, 1);
});
