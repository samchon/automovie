import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { listUnnamedMeasures } from "../../internal/test/archetypes/listUnnamedMeasures";
import { AutoMovieArchetypeSock } from "./AutoMovieArchetypeSock";

/** A crew sock for an adult's foot. */
const PARAMS: AutoMovieArchetypeSock.IParams = {
  foot: 0.22,
  ankle: 0.2,
  cuff: 0.19,
  length: 0.25,
  ankleHeight: 0.14,
  height: 0.25,
  allowance: { seam: 0.005, cuff: 0.01 },
  density: 0.2,
  segments: 8,
};

function cut(change: Partial<AutoMovieArchetypeSock.IParams> = {}): ReturnType<typeof cutGarment> {
  return cutGarment(AutoMovieArchetypeSock.draft({ file: "src/models/garment/AutoMovieArchetypeSock.test.ts", line: 22, column: 21 }, { ...PARAMS, ...change }));
}

describe("AutoMovieArchetypeSock", (): void => {
  it("cuts two halves held at the cuff and names where hands take it", (): void => {
    const sock = cut();
    assert.ok(sock.success, JSON.stringify(sock));
    assert.equal(sock.value.outlines.length, 2);
    assert.equal(sock.value.holds.length, 1);
    assert.deepEqual(
      sock.value.sites.map(({ id }) => id).sort(),
      ["cuffLeft", "cuffRight", "heel", "opening", "toe"],
    );
  });

  it("names each measure that is no number by its public field", (): void => {
    assert.deepEqual(
      listUnnamedMeasures({ ...PARAMS, spacing: 0.02 }, (changed) =>
        AutoMovieArchetypeSock.draft({ file: "src/models/garment/AutoMovieArchetypeSock.test.ts", line: 40, column: 9 }, changed),
      ),
      [],
    );
  });

  it("refuses a foot that its profile cannot have", (): void => {
    const refused: readonly (readonly [string, Partial<AutoMovieArchetypeSock.IParams>])[] = [
      ["$.length", { length: 0.1 }],
      ["$.ankleHeight", { ankleHeight: 0.1 }],
      ["$.ankleHeight", { ankleHeight: 0.26 }],
      ["$.cuff", { cuff: 0 }],
      ["$.segments", { segments: 1 }],
    ];
    for (const [path, change] of refused) {
      const sock = cut(change);
      assert.ok(!sock.success, path);
      assert.ok(sock.errors.some((error) => error.path === path), JSON.stringify(sock.errors));
    }
  });

  it("refuses a turn into the leg that is tighter than its seam", (): void => {
    // The turn is 5 mm long and high, and its cut line would lie 5 mm inside it.
    const sock = cut({ ankleHeight: 0.115 });
    assert.ok(!sock.success);
    assert.ok(sock.errors.some((error) => error.path.startsWith("$.pieces")), JSON.stringify(sock.errors));
  });
});
