import type { IAutoMovieModelConstraint, IAutoMovieModelDeclaration, IAutoMovieModelDraw } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelRow } from "./IModelRow";
import { drawModel } from "./drawModel";
import { prepareModelRows } from "./prepareModelRows";

type Formula = IAutoMovieModelDeclaration.IExpression<never>;
type Sum = Readonly<{ operator: "+" | "-" | "*" | "/"; left: Term; right: Term }>;
type Term = number | Sum;
/** A numerator over a positive denominator. */
type Fraction = readonly [bigint, bigint];

/** The decimal that a number was stated as. */
function stated(value: number): Fraction {
  const [whole, digits = ""] = String(value).split(".");
  return [BigInt(`${whole}${digits}`), 10n ** BigInt(digits.length)];
}

/** The exact value of a binary number. */
function held(value: number): Fraction {
  let scaled: number = value;
  let denominator: bigint = 1n;
  while (!Number.isInteger(scaled)) {
    scaled *= 2;
    denominator *= 2n;
  }
  return [BigInt(scaled), denominator];
}

function exact(term: Term): Fraction {
  if (typeof term === "number") return stated(term);
  const [a, b] = exact(term.left);
  const [c, d] = exact(term.right);
  if (term.operator === "+") return [a * d + c * b, b * d];
  if (term.operator === "-") return [a * d - c * b, b * d];
  if (term.operator === "*") return [a * c, b * d];
  return c < 0n ? [-a * d, -b * c] : [a * d, b * c];
}

/** Whether a binary number lies within a distance of an exact one. */
function within(value: number, target: Fraction, distance: number): boolean {
  const [a, b] = held(value);
  const [c, d] = target;
  const [e, f] = held(distance);
  const gap: bigint = a * d - c * b;
  return (gap < 0n ? -gap : gap) * f <= e * b * d;
}

test("each coefficient and bound lies within its error of the exact sum of the stated decimals", (): void => {
  const total: Sum = { operator: "+", left: 0.1, right: 0.2 };
  const ratio: Sum = { operator: "/", left: { operator: "*", left: 0.1, right: 3 }, right: 0.3 };
  const terms: Readonly<Record<string, Sum>> = {
    cancelled: { operator: "-", left: total, right: 0.3 },
    chained: {
      operator: "/",
      left: { operator: "*", left: { operator: "+", left: 0.7, right: 0.1 }, right: { operator: "-", left: 0.4, right: 1.3 } },
      right: 0.9,
    },
    product: { operator: "*", left: 0.7, right: 1.1 },
    ratio,
    third: { operator: "/", left: 1, right: 3 },
    total,
  };
  const [row] = prepareModelRows({
    family: "sums", constraints: [{ terms, minimum: ratio, maximum: 0.3, reason: "decimals" }],
  });
  assert.ok(row);
  for (const [name, term] of Object.entries(terms))
    assert.ok(within(row.terms[name]!, exact(term), row.coeffErrors?.[name] ?? 0), name);
  assert.ok(within(row.minimum!, exact(ratio), row.minimumError ?? 0));
  assert.ok(within(row.maximum!, exact(0.3), row.maximumError ?? 0));
  // Without the errors the sum and its cancellation both miss.
  assert.ok(!within(row.terms.total!, exact(total), 0));
  assert.ok(!within(row.terms.cancelled!, [0n, 1n], 0));
  // The errors stay at the size of a rounding of the operands.
  for (const error of Object.values(row.coeffErrors ?? {})) assert.ok(error <= 8 * Number.EPSILON);
});

test("a row whose stated decimals meet its bound holds although each number rounds away from it", (): void => {
  const zeros = (count: number): string => "0".repeat(count);
  // Both factors round down by almost half a unit, and their product by as much.
  const factor: number = Number(`1.${zeros(15)}55289`);
  const width: number = Number(`1.24${zeros(14)}999`);
  // The product of the two decimals, to 22 places.
  const least: number = Number(`1.24${zeros(13)}7854836`);
  assert.equal((least - factor * width) / Number.EPSILON, 2);
  const draw = (minimum: number, rest: Partial<IAutoMovieModelDraw>) => drawModel({
    family: "beam", units: { width: "m" }, unseeded: "midpoint",
    constraints: [{ terms: { width: factor }, minimum, reason: "span" }], ...rest,
  });
  const band = { bands: { width: { unit: "m", minimum: 1, maximum: width, source: { type: "estimate", reason: "stock" } } } } as const;
  for (const rest of [{ fixed: { width } }, band]) {
    const met = draw(least, rest);
    assert.ok(met.success);
    assert.equal(met.value.dimensions.width, width);
    const missed = draw(least + 8 * Number.EPSILON, rest);
    assert.ok(!missed.success);
    assert.deepEqual(missed.errors.map(({ segments, reason }) => [segments, reason]),
      [["fixed" in rest ? ["constraints", 0] : ["bands", "width"], "span"]]);
  }
});

test("rows that share a constant tree compute each of its nodes once", (): void => {
  const nodes: number = 5;
  const tally: { reads: number } = { reads: 0 };
  const tree = (): Formula => {
    let node: Formula = 0.1;
    for (let i: number = 0; i < nodes; ++i) {
      const left: Formula = node;
      node = {
        operator: "+",
        get left(): Formula {
          ++tally.reads;
          return left;
        },
        right: 0.1,
      };
    }
    return node;
  };
  const rows = (count: number, constant: () => Formula): readonly (IModelRow | null)[] => {
    tally.reads = 0;
    return prepareModelRows({
      family: "rows",
      constraints: Array.from({ length: count }, (_, i): IAutoMovieModelConstraint => ({
        terms: { height: constant(), width: 1 }, maximum: constant(), reason: `row ${i}`,
      })),
    });
  };
  for (const count of [4, 8]) {
    const separate = rows(count, tree);
    // One tree for the coefficient and one for the bound of each row.
    assert.equal(tally.reads, 2 * count * nodes);
    const shared: Formula = tree();
    const reused = rows(count, () => shared);
    assert.equal(tally.reads, nodes);
    assert.deepEqual(reused, separate);
  }
});

test("a shared constant without a value is told at every place that reads it", (): void => {
  const broken = { operator: "/", left: 1, right: 0 } as const;
  const findings: [path: (string | number)[], reason: string][] = [];
  const rows = prepareModelRows({
    family: "ratio",
    constraints: [
      { terms: { width: broken }, minimum: broken, reason: "first" },
      { terms: { width: 1 }, maximum: 2, reason: "second" },
      { terms: { width: broken }, reason: "third" },
    ],
  }, (path, reason) => findings.push([path, reason]));
  const reason: string = "A dimension divisor is zero";
  assert.deepEqual(findings, [
    [["constraints", 0, "terms", "width"], reason],
    [["constraints", 0, "minimum"], reason],
    [["constraints", 2, "terms", "width"], reason],
  ]);
  assert.deepEqual(rows.map((row) => row?.reason), [undefined, "second", undefined]);
});

test("a size named like a property of every object binds a row as any other name does", (): void => {
  const special: string = "__proto__";
  const trial = (name: string, height: number) => {
    const result = drawModel({
      family: "frame", unseeded: "midpoint",
      units: { [name]: "m", width: "m" }, fixed: { [name]: height },
      bands: { width: { unit: "m", minimum: 1, maximum: 3, source: { type: "estimate", reason: "stock" } } },
      constraints: [
        { terms: { [name]: { operator: "+", left: 0.1, right: 0.2 }, width: 1 }, maximum: 2.3, reason: "sum" },
        { terms: { [name]: 1 }, maximum: 3, reason: "height" },
      ],
    });
    const plain = (text: string): string => text.split(name).join("height");
    return {
      dimensions: Object.entries(result.value!.dimensions).map(([key, value]) => [plain(key), value]),
      findings: result.success ? [] : result.errors.map(({ segments, reason, fix }) => [segments, reason, plain(fix!)]),
    };
  };
  // Both names sort before the width.
  for (const height of [1, 4]) assert.deepEqual(trial(special, height), trial("_height", height));
  const fitted = trial(special, 1);
  assert.deepEqual(fitted.findings, []);
  // A height of 1 m leaves the width 1 to 2 m.
  assert.deepEqual(fitted.dimensions.map(([key]) => key), ["height", "width"]);
  assert.ok(Math.abs(Number(fitted.dimensions[1]![1]) - 1.5) <= 4 * Number.EPSILON);
  // At 4 m the sum still leaves 1 to 1.1 m, and only the second row refuses the height.
  assert.deepEqual(trial(special, 4).findings.map(([segments, reason]) => [segments, reason]), [[["constraints", 1], "height"]]);
});

test("a bound that fails and is set right draws as it did before", (): void => {
  const draw = (maximum: Formula): IAutoMovieModelDraw => ({
    family: "opening", units: { height: "m", width: "m" }, unseeded: "midpoint",
    fixed: { height: 1 },
    bands: { width: { unit: "m", minimum: 1, maximum: 3, source: { type: "estimate", reason: "stock" } } },
    constraints: [
      { terms: { height: 1, width: 1 }, maximum, reason: "sum" },
      { terms: { height: 1 }, minimum: 2, reason: "height" },
    ],
  });
  const sound: IAutoMovieModelDraw = draw({ operator: "*", left: 1.5, right: 2 });
  const before = drawModel(sound);
  assert.equal(before.value?.dimensions.width, 1.5);
  assert.ok(!before.success);
  assert.deepEqual(before.errors.map(({ segments }) => segments), [["constraints", 1]]);
  const broken = drawModel(draw({ operator: "/", left: 3, right: 0 }));
  assert.ok(!broken.success);
  assert.deepEqual(broken.errors.map(({ segments }) => segments), [["constraints", 0, "maximum"], ["constraints", 1]]);
  // The broken row leaves the width its whole band.
  assert.equal(broken.value?.dimensions.width, 2);
  assert.deepEqual(drawModel(sound), before);
  assert.deepEqual(drawModel(structuredClone(sound)), before);
});
