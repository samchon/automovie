import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { stream } from "./stream";

function draws(seed: string, ensemble: string, index: number, name: string): number[] {
  const random = stream(seed, ensemble, index, name);
  return [random.float(0), random.float(1), random.float(2)];
}

describe("stream (ensemble attribute)", () => {
  test("replays the same draws and key for the same member and quantity", () => {
    assert.deepEqual(draws("take", "crowd", 3, "height"), draws("take", "crowd", 3, "height"));
    assert.equal(stream("take", "crowd", 3, "height").seed, stream("take", "crowd", 3, "height").seed);
  });

  test("keys another seed, ensemble, member or quantity to another stream", () => {
    const base: string = stream("take", "crowd", 3, "height").seed;
    const others: string[] = [
      stream("other", "crowd", 3, "height").seed,
      stream("take", "queue", 3, "height").seed,
      stream("take", "crowd", 4, "height").seed,
      stream("take", "crowd", 3, "role").seed,
    ];
    assert.equal(new Set([base, ...others]).size, 5);
  });
});
