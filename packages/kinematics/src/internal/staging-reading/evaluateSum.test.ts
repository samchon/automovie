import type { IAutoMovieNumberSum } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { near } from "../test/trial/near";
import { evaluateSum } from "./evaluateSum";
import { readSum } from "./readSum";

type Operand = number | { readonly kind: "named"; readonly id: string };

test("raises a group after one read and preserves the signed unwrapped rate", (): void => {
  const rate = { type: "sum", terms: [{ value: 740 }, { value: 20, factor: -1 }], by: [{ terms: [{ value: 4 }], power: -1 }] } as const;
  const measured = [readSum(rate), evaluateSum<number>(rate, (value) => value)];
  for (const power of [0, 8, 16]) {
    let reads = 0;
    const quantity = { type: "sum", terms: [{ value: 12 }], by: [{ terms: [{ get value() { ++reads; return 0.5; } }], power }] } as const;
    measured.push(readSum(quantity), evaluateSum<number>(quantity, (value) => value));
    assert.equal(reads, 2);
  }
  assert.deepEqual(measured, [180, 180, 12, 12, 12 / 256, 12 / 256, 12 / 65536, 12 / 65536]);
});

test("evaluates deferred terms, factors, extrema, by groups and wrapping in written order", (): void => {
  const values: Readonly<Record<string, number>> = {
    a: 10,
    b: 4,
    scale: 1.5,
    cap: 12,
    mult: 2,
  };
  const visited: string[] = [];
  const evalOperand = (
    operand: Operand,
    segments: readonly (string | number)[],
  ): number | null => {
    if (typeof operand === "number") return operand;
    visited.push(`${operand.id}@${segments.join(".")}`);
    return values[operand.id] ?? null;
  };
  const sum: IAutoMovieNumberSum<Operand> = {
    type: "sum",
    terms: [
      { value: { kind: "named", id: "a" }, factor: [{ kind: "named", id: "scale" }, 2] },
      {
        value: {
          type: "least",
          terms: [
            { value: { kind: "named", id: "cap" } },
            { value: { kind: "named", id: "b" }, factor: { kind: "named", id: "mult" } },
          ],
        },
        factor: -1,
      },
    ],
    factor: 0.5,
    by: [{ terms: [{ value: { kind: "named", id: "mult" } }] }],
  };
  const result: number | null = evaluateSum(sum, evalOperand, ["goal", "value"]);
  // (10 * 1.5 * 2 + (-1) * min(12, 4 * 2)) * 0.5 * 2 = (30 - 8) * 1 = 22
  assert.notEqual(result, null);
  near(result!, 22, 1e-12, "evaluated deferred sum");
  assert.deepEqual(visited, [
    "a@goal.value.terms.0.value",
    "scale@goal.value.terms.0.factor.0",
    "cap@goal.value.terms.1.value.terms.0.value",
    "b@goal.value.terms.1.value.terms.1.value",
    "mult@goal.value.terms.1.value.terms.1.factor",
    "mult@goal.value.by.0.terms.0.value",
  ]);

  const wrapped: number | null = evaluateSum<Operand>(
    {
      type: "sum",
      terms: [{ value: { kind: "named", id: "a" }, factor: -18 }],
      wrap: "degrees",
    },
    evalOperand,
  );
  near(wrapped!, 180, 1e-12, "positive half-turn tie");
});

test("reads the value of each term once", (): void => {
  const reads: number[] = [0, 0];
  const counted = (
    index: number,
    value: IAutoMovieNumberSum.ITerm<number>["value"],
  ): IAutoMovieNumberSum.ITerm<number> => ({
    get value(): IAutoMovieNumberSum.ITerm<number>["value"] {
      ++reads[index]!;
      return value;
    },
  });
  const result: number | null = evaluateSum<number>(
    {
      type: "sum",
      terms: [
        counted(0, 3),
        counted(1, { type: "least", terms: [{ value: 5 }, { value: 4 }] }),
      ],
    },
    (operand) => operand,
  );
  assert.equal(result, 7);
  assert.deepEqual(reads, [1, 1]);
});

test("returns null immediately and records exact failing segment path when a deferred operand is missing", (): void => {
  const seen: string[] = [];
  const result: number | null = evaluateSum<Operand>(
    {
      type: "sum",
      terms: [
        { value: 5, factor: { kind: "named", id: "missing" } },
        { value: { kind: "named", id: "neverVisited" } },
      ],
    },
    (operand, segments): number | null => {
      if (typeof operand === "number") return operand;
      seen.push(`${operand.id}@${segments.join(".")}`);
      return null;
    },
    ["statements", 2, "offset"],
  );
  assert.equal(result, null);
  assert.deepEqual(seen, ["missing@statements.2.offset.terms.0.factor"]);
});
