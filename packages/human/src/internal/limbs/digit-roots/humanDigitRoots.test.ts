import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanDigitRootSetParams } from "./IHumanDigitRootSetParams";
import type { IHumanDigitRootSpec } from "./IHumanDigitRootSpec";
import { scaleHumanDigitRootChords } from "./scaleHumanDigitRootChords";
import { validateHumanDigitRootSpec } from "./validateHumanDigitRootSpec";

const SYNTHETIC_SET: IHumanDigitRootSetParams = {
  arm: [
    {
      digit: "digit.alpha",
      root: { station: -2, reach: [0.9, 0.85, 0.95, 0.92], bury: 10 },
      chords: [1, 2, 3, 4, 5, 6, 7, 8],
      places: [{ knot: 1, side: 0, proud: 0.5 }],
    },
  ],
  leg: [
    {
      digit: "digit.beta",
      root: { station: 0, reach: [1, 0.9, 0.9, 0.85], bury: 12 },
      chords: [4, 2, 1, 2],
    },
  ],
};

describe("digit root parameterization", () => {
  test("scales chords homogeneously and reverses phase indices as an exact bilateral involution", () => {
    const chords: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8];
    const unmirrored: number[] = scaleHumanDigitRootChords(chords, 1.5, false);
    for (let k: number = 0; k < chords.length; ++k) {
      assert.ok(nclose(unmirrored[k]!, 1.5 * chords[k]!, 1e-12));
    }

    const mirrored: number[] = scaleHumanDigitRootChords(chords, 1, true);
    // k = 0 (+u) and k = n/2 (-u) are fixed points; k <-> n - k swap.
    assert.deepStrictEqual(mirrored, [1, 8, 7, 6, 5, 4, 3, 2]);
    // Reflecting twice recovers the exact original chords.
    assert.deepStrictEqual(
      scaleHumanDigitRootChords(mirrored, 1, true),
      [...chords],
    );
  });

  test("refuses non-positive reaches, bury lengths, chords, scales, or negative place knots", () => {
    const valid: IHumanDigitRootSpec = SYNTHETIC_SET.arm[0]!;
    for (const station of [NaN, Infinity, -Infinity])
      assert.ok(
        throwsError(
          () => validateHumanDigitRootSpec({
            ...valid,
            root: { ...valid.root, station },
          }),
          "station",
        ),
      );
    assert.ok(
      throwsError(
        () => validateHumanDigitRootSpec({
          ...valid,
          root: { ...valid.root, station: Number.MAX_VALUE, bury: 1 },
        }),
        "buried pole",
      ),
    );
    assert.ok(
      throwsError(
        () => validateHumanDigitRootSpec({ ...valid, digit: "" }),
        "non-empty",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          validateHumanDigitRootSpec({
            ...valid,
            root: { ...valid.root, bury: 0 },
          }),
        "bury",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          validateHumanDigitRootSpec({
            ...valid,
            root: { ...valid.root, reach: [1, 0, 1, 1] },
          }),
        "reach",
      ),
    );
    assert.ok(
      throwsError(
        () => validateHumanDigitRootSpec({ ...valid, chords: [] }),
        "at least one",
      ),
    );
    assert.ok(
      throwsError(
        () => validateHumanDigitRootSpec({ ...valid, chords: [2, -1] }),
        "positive blend chords",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          validateHumanDigitRootSpec({
            ...valid,
            places: [{ knot: -1, side: 0, proud: 0 }],
          }),
        "knot indices",
      ),
    );
    assert.ok(
      throwsError(() => scaleHumanDigitRootChords([1, 2], 0, false), "scale"),
    );
    for (const scale of [Infinity, NaN])
      assert.ok(throwsError(() => scaleHumanDigitRootChords([1], scale, false), "scale"));
    for (const chord of [Infinity, NaN, Number.MAX_VALUE])
      assert.ok(throwsError(() => scaleHumanDigitRootChords([1, chord], 2, true), "chord"));
    assert.ok(throwsError(
      () => scaleHumanDigitRootChords([Number.MIN_VALUE], 0.25, false), "chord",
    ));
  });
});
