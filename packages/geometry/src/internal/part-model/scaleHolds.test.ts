import type {
  IAutoMovieDirection,
  IAutoMovieDirections,
  IAutoMovieNumberSum,
  IAutoMovieStagingNumber,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { scaleHolds } from "./scaleHolds";

type Group = IAutoMovieNumberSum.IGroup<IAutoMovieStagingNumber>;

function isExtremum(
  value: Group["terms"][number]["value"],
): value is IAutoMovieNumberSum.IExtremum<IAutoMovieStagingNumber> {
  return typeof value !== "number" && (value.type === "least" || value.type === "greatest");
}

/** What a number gives by the rules of its declaration, in metres. */
function read(value: IAutoMovieStagingNumber): number {
  if (typeof value === "number") return value;
  if (value.type === "shared") return read(value.number);
  assert.ok(value.type === "sum");
  const factor = (by: Group["factor"]): number => {
    if (by === undefined) return 1;
    // A pendulum has a length of its own, so only a method of lists tells a list.
    return typeof by === "object" && "reduce" in by
      ? by.reduce<number>((all, one) => all * read(one), 1)
      : read(by);
  };
  const group = ({ terms, factor: by, power = 1 }: Group): number =>
    (factor(by) * terms.reduce<number>((sum, term) => {
      const inner = term.value;
      const one: number = isExtremum(inner)
        ? Math[inner.type === "least" ? "min" : "max"](...inner.terms.map((row) => read(row.value) * factor(row.factor)))
        : read(inner);
      return sum + one * factor(term.factor);
    }, 0)) ** power;
  return (value.by ?? []).reduce<number>((all, one) => all * group(one), group(value));
}

/** The held value of X, which each case states as a number. */
function heldX(holds: IAutoMovieDirections): IAutoMovieStagingNumber {
  assert.ok(holds.x?.type === "held");
  const { value } = holds.x;
  assert.ok(typeof value === "number" || !("keys" in value));
  return value;
}

describe("scaleHolds", (): void => {
  test("a sum of lengths grows as a whole, with its factors, extremes and powers", (): void => {
    const sums: readonly (readonly [IAutoMovieStagingNumber, number])[] = [
      [0.25, 0.25],
      [{ type: "sum", terms: [{ value: 0.5, factor: 3 }, { value: -0.25 }] }, 1.25],
      [{ type: "sum", factor: [2, 0.5], terms: [{ value: 0.5 }], by: [{ terms: [{ value: 3 }] }] }, 1.5],
      [{ type: "sum", terms: [
        { value: { type: "least", terms: [{ value: 2 }, { value: 0.5, factor: 3 }] } },
        { value: { type: "greatest", terms: [{ value: 0.25 }, { value: 1 }] }, factor: 2 },
      ] }, 3.5],
      // The square of a length is no length, so its declared result grows and not its terms.
      [{ type: "sum", power: 2, terms: [{ value: 3 }] }, 9],
      [{ type: "shared", id: "gap", number: { type: "sum", terms: [{ value: 0.5 }] } }, 0.5],
    ];
    for (const [value, metres] of sums) {
      assert.equal(read(value), metres);
      const holds: IAutoMovieDirections = { x: { type: "held", value } };
      const grown: IAutoMovieDirections = scaleHolds(holds, 4);
      assert.equal(read(heldX(grown)), 4 * metres);
      assert.equal(read(heldX(scaleHolds(grown, 0.25))), metres);
      assert.equal(scaleHolds(holds, 1), holds);
    }
  });

  test("bounds, keys, tables and draws grow by the size, and a turn or a measured length does not", (): void => {
    const at = { type: "instant", id: "start" } as const;
    const length: IAutoMovieStagingNumber = {
      type: "length", share: 0.5, from: { type: "body", body: "a" }, to: { type: "body", body: "b" },
    };
    const turn = { type: "held", value: 30 } as const;
    const holds: IAutoMovieDirections = {
      x: { type: "bounded", least: -0.25, most: 0.5 },
      y: { type: "held", value: { keys: [{ at, value: 0.25, rate: -0.5 }, { at, value: 1 }] } },
      z: { type: "bounded", least: length },
      turnX: turn, turnY: { type: "bounded", least: -5 }, turnZ: { type: "open" },
    };
    const grown: IAutoMovieDirections = scaleHolds(holds, 2);
    assert.deepEqual(grown, {
      ...holds,
      x: { type: "bounded", least: -0.5, most: 1 },
      y: { type: "held", value: { keys: [{ at, value: 0.5, rate: -1 }, { at, value: 2 }] } },
    });
    assert.equal(grown.turnX, turn);
    assert.deepEqual(scaleHolds(grown, 0.5), holds);

    const table = { type: "table", by: "stride", rows: [{ at: 1, value: 0.25 }, { at: 2, value: 0.5 }], otherwise: 1 } as const;
    const drawn = { type: "drawn", mean: 0.5, deviation: 0.125, most: 1, per: "body" } as const;
    for (const [value, expected] of [
      [table, { ...table, rows: [{ at: 1, value: 0.5 }, { at: 2, value: 1 }], otherwise: 2 }],
      [{ ...drawn, law: "normal" }, { ...drawn, law: "normal", mean: 1, deviation: 0.25, most: 2 }],
      // The logarithm of a length twice as large lies apart by the same spread.
      [{ ...drawn, law: "lognormal" }, { ...drawn, law: "lognormal", mean: 1, most: 2 }],
    ] as const)
      assert.deepEqual(heldX(scaleHolds({ x: { type: "held", value } }, 2)), expected);
  });

  test("what is kept, rested or open names no length", (): void => {
    const directions: readonly IAutoMovieDirection[] = [
      { type: "kept", at: { type: "instant", id: "start" } }, { type: "rested" }, { type: "open" },
    ];
    for (const direction of directions) assert.equal(scaleHolds({ x: direction }, 3).x, direction);
  });
});
