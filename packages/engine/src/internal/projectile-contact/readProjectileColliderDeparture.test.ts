import type { IAutoMovieProjectileFirstContact } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readProjectileColliderDeparture } from "./readProjectileColliderDeparture";

describe("readProjectileColliderDeparture", () => {
  type Prepare = NonNullable<IAutoMovieProjectileFirstContact.IDepartureReader["prepare"]>;

  test("reads a departure through the prepared reader and keeps the preparation", () => {
    const calls: unknown[][] = [];
    const prepare = ((projectile: unknown, options: unknown) => (contact: unknown) => {
      calls.push([projectile, options, contact]);
      return 0.5;
    }) as unknown as Prepare;
    const reader = readProjectileColliderDeparture(prepare);
    assert.equal(reader.prepare, prepare);
    const read = (reader as unknown as (a: unknown, b: unknown, c: unknown) => unknown)("p", "o", "c");
    assert.equal(read, 0.5);
    assert.deepEqual(calls, [["p", "o", "c"]]);
  });
});
