import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawModel } from "./drawModel";

type Bound = IAutoMovieModelDeclaration.IExpression<never>;

const source = { type: "estimate", reason: "maker" } as const;

/** 0.3 as a sum. In binary it lies one step above the number 0.3. */
const SUM = { operator: "+", left: 0.1, right: 0.2 } as const;

/** 0.3 as a difference. In binary it lies one step below the number 0.3. */
const REST = { operator: "-", left: 0.7, right: 0.4 } as const;

/** The number next to 0.3 from below, which the rounding of the sum does not reach. */
const BELOW: number = 0.3 - Number.EPSILON / 4;

/** A number four steps above 0.3, which the rounding of neither formula reaches. */
const ABOVE: number = 0.3 + Number.EPSILON;

function rod(size: number | null, rest: Partial<IAutoMovieModelDraw>) {
  return drawModel({
    family: "rod", units: { x: "m" }, unseeded: "midpoint", ...(size !== null && { fixed: { x: size } }), ...rest,
  });
}

function range(minimum: Bound, maximum: Bound): IAutoMovieModelBand<Bound> {
  return { unit: "m", minimum, maximum, source };
}

function between(minimum: Bound, maximum: Bound): Pick<IAutoMovieModelDraw, "bands"> {
  return { bands: { x: range(minimum, maximum) } };
}

function atLeast(minimum: Bound, open?: "minimum"): Readonly<Record<"x", IAutoMovieModelLimit>> {
  return { x: { unit: "m", minimum, maximum: null, source: "fit", ...(open && { open }) } };
}

/** Where a draw was refused and where it was warned about. */
function told(result: ReturnType<typeof rod>): readonly [errors: unknown[], warnings: unknown[]] {
  return [
    result.success ? [] : result.errors.map(({ segments }) => segments),
    (result.warnings ?? []).map(({ segments }) => segments),
  ];
}

const NOTHING: ReturnType<typeof told> = [[], []];

test("a stated size leaves a calculated end of its band only by more than the rounding of that end", () => {
  assert.ok(0.1 + 0.2 > 0.3 && 0.7 - 0.4 < 0.3);
  const warned: ReturnType<typeof told> = [[], [["fixed", "x"]]];
  for (const [band, size, expected] of [
    [between(SUM, 1), 0.3, NOTHING], [between(SUM, 1), BELOW, warned],
    [between(0.1, REST), 0.3, NOTHING], [between(0.1, REST), ABOVE, warned],
    // A published number is exact, however close to 0.3 it lies.
    [between(0.1 + 0.2, 1), 0.3, warned], [between(0.1, 0.7 - 0.4), 0.3, warned],
  ] as const) assert.deepEqual(told(rod(size, band)), expected, JSON.stringify([band, size]));
});

test("a calculated lower limit admits its own rounding where it is closed, and excludes it where it is open", () => {
  const refused: ReturnType<typeof told> = [[["fixed", "x"]], []];
  for (const [limits, size, expected] of [
    [atLeast(SUM), 0.3, NOTHING], [atLeast(SUM), BELOW, refused],
    [atLeast(0.1 + 0.2), 0.3, refused],
    [atLeast(SUM, "minimum"), 0.3, refused], [atLeast(SUM, "minimum"), 0.1 + 0.2, refused],
    [atLeast(SUM, "minimum"), ABOVE, NOTHING],
    [atLeast(0.3, "minimum"), 0.3, refused], [atLeast(0.3, "minimum"), 0.1 + 0.2, NOTHING],
  ] as const) assert.deepEqual(told(rod(size, { limits })), expected, JSON.stringify([limits, size]));
});

test("a count starts at the whole number that its calculated end reaches", () => {
  // Three spans of 0.1 in 0.3, which the quotient of the sum puts a little above 3.
  const spans = { operator: "/", left: SUM, right: 0.1 } as const;
  assert.ok((0.1 + 0.2) / 0.1 > 3);
  const row = (minimum: Bound, count?: number) => drawModel({
    family: "row", units: { n: "" }, unseeded: "midpoint", ...(count !== undefined && { fixed: { n: count } }),
    bands: { n: { unit: "", minimum, maximum: 5, whole: true, source } },
  });
  const drawn = row(spans);
  assert.ok(drawn.success);
  assert.equal(drawn.value.dimensions.n, 4);
  assert.deepEqual(told(row(spans, 3)), NOTHING);
  assert.deepEqual(told(row(spans, 2)), [[], [["fixed", "n"]]]);
  // An end at 3.1 reaches no whole number.
  assert.deepEqual(told(row({ operator: "/", left: 0.31, right: 0.1 })), [[["bands", "n"]], []]);

  const limited = (count: number) => drawModel({
    family: "row", units: { n: "" }, fixed: { n: count },
    limits: { n: { unit: "", minimum: spans, maximum: null, whole: true, source: "fit" } },
  });
  assert.deepEqual(told(limited(3)), NOTHING);
  assert.deepEqual(told(limited(2)), [[["fixed", "n"]], []]);
});

test("two ends that only rounding has crossed are one size, and ends that miss each other are refused", () => {
  const met = rod(null, between(SUM, 0.3));
  assert.ok(met.success, JSON.stringify(met));
  // The published end stays where it is.
  assert.equal(met.value.dimensions.x, 0.3);
  for (const band of [between(SUM, BELOW), between(0.1 + 0.2, 0.3)])
    assert.deepEqual(told(rod(null, band)), [[["bands", "x"]], []]);

  const cut = rod(null, {
    ...between(0.1, 0.3), choices: { cut: { options: { a: { narrows: { x: range(SUM, 0.6) } } } } },
  });
  assert.ok(cut.success, JSON.stringify(cut));
  assert.equal(cut.value.dimensions.x, 0.3);
});

test("the choice of an option reads a calculated end as the drawn size does", () => {
  const options: readonly IAutoMovieModelOption[] = [{ narrows: { x: range(SUM, 0.6) } }, { limits: atLeast(SUM) }];
  for (const option of options)
    for (const [size, name] of [[0.3, "a"], [BELOW, "b"]] as const) {
      const result = rod(size, { ...between(0.1, 1), choices: { cut: { options: { a: option, b: {} } } } });
      assert.deepEqual(told(result), NOTHING);
      assert.equal(result.value!.provenance.models.cut, name, `${Object.keys(option)[0]} at ${size}`);
    }
});

test("a solve finds and refuses the same sizes at a millionth of the scale", () => {
  const side = (scale: number, area: number) => drawModel({
    family: "square", units: { x: "" }, laws: { x: {
      type: "solve", minimum: 0, maximum: 3 * scale, value: area * scale * scale,
      measure: { operator: "*", left: { dimension: "x" }, right: { dimension: "x" } },
    } },
  });
  for (const scale of [1, 1e-6]) {
    const found = side(scale, 2);
    assert.ok(found.success, JSON.stringify(found));
    // A miss of 1e-9 of the greatest measure, 9, moves a side of 1.4 by about 3e-9.
    assert.ok(Math.abs(found.value.dimensions.x! / scale - Math.SQRT2) <= 1e-8, `scale ${scale}`);
    const beyond = side(scale, 9 * (1 + 1e-6));
    assert.deepEqual(told(beyond), [[["laws", "x"]], []]);
    assert.ok(Math.abs(beyond.value!.dimensions.x! / scale - 3) <= 1e-8);
  }
});
