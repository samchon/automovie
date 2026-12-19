import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeBand } from "./AutoMovieArchetypeBand";

describe("AutoMovieArchetypeBand", (): void => {
  test("records an inclusive band with its unit, source and provisional mark", (): void => {
    const band = AutoMovieArchetypeBand.of("N", 10, 20, "a measured range", true);
    assert.deepEqual(band, {
      minimum: 10,
      maximum: 20,
      unit: "N",
      source: "a measured range",
      provisional: true,
    });
    const fixed = AutoMovieArchetypeBand.metres(0.5, 0.5, "a fixed value");
    assert.equal(fixed.minimum, 0.5);
    assert.equal(fixed.maximum, 0.5);
    assert.equal(fixed.unit, "m");
    assert.equal(fixed.provisional, undefined);
  });

  test("refuses a reversed band", (): void => {
    assert.throws(() => AutoMovieArchetypeBand.of("m", 2, 1, "reversed"));
    assert.throws(() => AutoMovieArchetypeBand.metres(2, 1, "reversed"));
  });

  test("spans read figures and skips rows without the dimension", (): void => {
    const band = AutoMovieArchetypeBand.across(
      {
        a: { length: 1.2 },
        b: {},
        c: { length: 1.6 },
        d: {},
      },
      "length",
      "read rows",
    );
    assert.equal(band.minimum, 1.2);
    assert.equal(band.maximum, 1.6);
    assert.equal(band.unit, "m");
    assert.equal(band.provisional, true);
    assert.equal(band.source, "read rows");
  });

  test("admits a stated end only when it does not exclude a read figure", (): void => {
    const rows = { a: { length: 1.2 }, b: { length: 1.6 } } as const;
    const extended = AutoMovieArchetypeBand.across(rows, "length", "fixed ends", {
      least: 1,
      most: 2,
    });
    assert.equal(extended.minimum, 1);
    assert.equal(extended.maximum, 2);
    assert.throws(() =>
      AutoMovieArchetypeBand.across(rows, "length", "excluded", { least: 1.5 }),
    );
    assert.throws(() =>
      AutoMovieArchetypeBand.across({}, "length", "no read figure"),
    );
  });
});
