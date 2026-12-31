import assert from "node:assert/strict";
import { test } from "vitest";

import { watchHost } from "../test/watchHost";
import { createLivePrefix } from "./createLivePrefix";

interface IStep {
  readonly id: string;
  before: IStep | null;
  heirs: number;
}

const step = (id: string, before: IStep | null = null): IStep => ({ id, before, heirs: 0 });

test("choices that all present ones have in common are given out, however many are present", () => {
  const live = createLivePrefix<IStep>();
  const taken = (): string => Array.from(live.release(), ({ id }) => id).join("");
  const a = step("a");
  live.append([a]);
  assert.equal(taken(), "a");
  const [b, c] = [step("b", a), step("c", a)];
  live.append([b, c]);
  assert.equal(taken(), "");
  // Both of the next second come from b, so c is given up and b is certain. They themselves are not.
  const [d, e] = [step("d", b), step("e", b)];
  live.append([d, e]);
  assert.equal(taken(), "b");
  const [f, g] = [step("f", d), step("g", e)];
  live.append([f, g]);
  assert.equal(taken(), "");
  // Two seconds that were followed elsewhere come from f alone, so d behind it is certain too.
  const x = step("x", f);
  live.adopt([step("y", x), step("z", x)], 2);
  assert.equal(taken(), "dfx");
  assert.equal(taken(), "");
});

test("one choice that is kept decides all before it", () => {
  const live = createLivePrefix<IStep>();
  let [left, right] = [step("l0"), step("r0")];
  live.append([left, right]);
  for (let i = 1; i < 4; ++i) {
    [left, right] = [step("l" + i, left), step("r" + i, right)];
    live.append([left, right]);
    assert.deepEqual(Array.from(live.release()), []);
  }
  live.keep(right);
  assert.deepEqual(Array.from(live.release(), ({ id }) => id), ["r0", "r1", "r2", "r3"]);
});

test.each([32, 64])("two ways side by side over %i seconds are given up one time", (count) => {
  const { value, calls } = watchHost(Set.prototype, "delete", () => {
    const live = createLivePrefix<IStep>();
    let [left, right] = [step("l"), step("r")];
    let released = 0;
    for (let i = 0; i < count; ++i) {
      live.append([left, right]);
      released += Array.from(live.release()).length;
      [left, right] = [step("l", left), step("r", right)];
    }
    assert.equal(released, 0);
    live.append([left]);
    return Array.from(live.release(), ({ id }) => id);
  });
  assert.deepEqual(value, Array.from({ length: count + 1 }, () => "l"));
  assert.equal(calls.length, count);
});
