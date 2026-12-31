import type {
  IAutoMovieModelBand,
  IAutoMovieModelChoice,
  IAutoMovieModelDraw,
  IAutoMovieModelFigures,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawModel } from "./drawModel";

type Choices = Readonly<Record<string, IAutoMovieModelChoice>>;
type Options = Readonly<Record<string, IAutoMovieModelOption>>;

const source = { type: "estimate", reason: "catalogue" } as const;

function within(minimum: number, maximum: number): IAutoMovieModelBand {
  return { unit: "m", minimum, maximum, source };
}

function atMost(maximum: number, name: string): IAutoMovieModelLimit {
  return { unit: "m", minimum: 0, maximum, source: name };
}

/** An axis that no option fits, since its one publication differs from the stated 2 m. */
function misfit(size: string): IAutoMovieModelChoice {
  return { options: { only: { figures: { [size]: 1 } } } };
}

/** An axis whose second option alone has the stated 2 m. */
function pick(size: string): IAutoMovieModelChoice {
  return { options: { x: { figures: { [size]: 1 } }, y: { figures: { [size]: 2 } } } };
}

/** Every size is stated as 2 m. */
function draw(choices: Choices, policy: Partial<IAutoMovieModelDraw> = { unseeded: "midpoint" }) {
  return drawModel({
    family: "rack", units: { s: "m", t: "m", u: "m" }, fixed: { s: 2, t: 2, u: 2 }, choices, ...policy,
  });
}

function models(result: ReturnType<typeof draw>): Readonly<Record<string, string>> {
  return result.value!.provenance.models;
}

/** The same declaration with its axes and options written the other way round. */
function reversed(choices: Choices): Choices {
  return Object.fromEntries(Object.entries(choices).reverse().map(([axis, choice]) =>
    [axis, { ...choice, options: Object.fromEntries(Object.entries(choice.options).reverse()) }]));
}

test("a fallback on one axis leaves an independent axis its fitting option", () => {
  const misfits: readonly IAutoMovieModelChoice[] = [
    misfit("s"),
    { ...misfit("s"), value: "only" },
    { options: { only: { bands: { s: within(0.5, 1) } } } },
    { options: { only: { choices: { inner: misfit("s") } } } },
  ];
  for (const odd of misfits)
    // Its name decides whether the fallback is settled before or after the other axis.
    for (const name of ["a", "z"]) {
      const choices: Choices = { b: pick("t"), [name]: odd };
      const result = draw(choices);
      assert.ok(result.success, JSON.stringify(result));
      assert.equal(models(result).b, "y");
      assert.equal(models(result)[name], "only");
      assert.deepEqual(result.warnings?.map(({ segments }) => segments), [["fixed", "s"]]);
      assert.deepEqual(draw(reversed(choices)), result);
    }
});

test("an option that is not chosen couples no axes", () => {
  const spare: IAutoMovieModelOption = { figures: { s: 2, t: 2 } };
  const stated = draw({ a: pick("t"), b: { value: "only", options: { ...misfit("s").options, spare } } });
  assert.ok(stated.success);
  assert.deepEqual(models(stated), { a: "y", b: "only" });
});

test("a seed draws from every option once an earlier axis needs a fallback", () => {
  const drawn = (choices: Choices): string[] => [...new Set(Array.from({ length: 32 }, (_, seed) => {
    const result = draw(choices, { seed });
    assert.ok(result.success);
    return models(result).b!;
  }))].sort();
  assert.deepEqual(drawn({ b: pick("t") }), ["y"]);
  assert.deepEqual(drawn({ a: misfit("s"), b: pick("t") }), ["x", "y"]);
});

/** Every way to state one option of each axis, in the order of the names. */
function statements(choices: Choices): Choices[] {
  let list: Choices[] = [{}];
  for (const axis of Object.keys(choices).sort()) {
    const { options } = choices[axis]!;
    list = list.flatMap((made) => Object.keys(options).sort().map((value): Choices =>
      ({ ...made, [axis]: { options, value } })));
  }
  return list;
}

test("axes that share a size decide as a search of all their combinations does", () => {
  const tables: readonly (readonly [Readonly<Record<string, Options>>, Readonly<Record<string, string>>])[] = [
    // A narrowing decides on the band of an earlier axis.
    [{
      a: { p: { bands: { s: within(1, 3) } }, q: { bands: { s: within(1.5, 2.5) } } },
      b: { m: { narrows: { s: within(1, 1.8) } }, n: { narrows: { s: within(2, 3) } } },
      c: pick("t").options,
    }, { a: "p", b: "n", c: "y" }],
    // The first band fits neither narrowing.
    [{
      a: { p: { bands: { s: within(0.5, 1.5) } }, q: { bands: { s: within(1, 3) } } },
      b: { m: { narrows: { s: within(2, 3) } }, n: { narrows: { s: within(1, 1.2) } } },
    }, { a: "q", b: "m" }],
    // A later figure takes the place of a band that the size leaves.
    [{
      a: { p: { bands: { s: within(0.5, 1) } } },
      b: { m: { narrows: { s: within(0.4, 0.9) } }, n: { figures: { s: 2 } } },
    }, { a: "p", b: "n" }],
    // The middle axis couples a size of the first with one of the last.
    [{
      a: { p: { bands: { s: within(0.5, 1) } }, q: { bands: { s: within(1, 3) } } },
      b: {
        m: { narrows: { s: within(0.5, 1.8) }, figures: { t: 2 } },
        n: { narrows: { s: within(1, 3) }, figures: { t: 1 } },
        o: { narrows: { s: within(1, 3) } },
      },
      c: { x: { bands: { t: within(0.5, 1) } }, y: { bands: { t: within(1, 3) } } },
    }, { a: "q", b: "o", c: "y" }],
  ];
  for (const [table, expected] of tables)
    // An axis without a fitting option stands before, after or outside of the search.
    for (const name of [null, "0", "z"]) {
      const choices: Choices = {
        ...Object.fromEntries(Object.entries(table).map(([axis, options]) => [axis, { options }])),
        ...(name !== null && { [name]: misfit("u") }),
      };
      const strays: number = name === null ? 0 : 1;
      const best = statements(choices).map((stated) => draw(stated))
        .find(({ success, warnings }) => success && (warnings?.length ?? 0) === strays);
      assert.ok(best);
      assert.deepEqual(models(best), { ...expected, ...(name !== null && { [name]: "only" }) });
      assert.deepEqual(draw(choices), best);
      assert.deepEqual(draw(reversed(choices)), best);
    }
});

test("options that a limit rules out are refused in the order of their names, and leave the other axes theirs", () => {
  const choices: Choices = {
    a: { options: { q: { limits: { s: atMost(1.5, "second") } }, p: { limits: { s: atMost(1, "first") } } } },
    b: pick("t"),
  };
  for (const written of [choices, reversed(choices)]) {
    const result = draw(written);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ segments, value, reason }) => [segments, value, reason]),
      [[["fixed", "s"], 2, "p: s outside first. q: s outside second"]]);
    assert.deepEqual(models(result), { a: "p", b: "y" });
  }
});

test("a settled axis is not judged again, and each range of figures is read once", () => {
  const counted = (count: number): { readonly limitReads: number; readonly rowReads: number } => {
    let limitReads: number = 0;
    let rowReads: number = 0;
    const figures = (...sizes: readonly number[]): IAutoMovieModelFigures => ({
      unit: "m", source, dimension: "size",
      get rows() {
        ++rowReads;
        return Object.fromEntries(sizes.map((size, i) => [`maker${i}`, { size }]));
      },
    });
    const names: readonly string[] = Array.from({ length: count }, (_, i) => `k${String(i).padStart(2, "0")}`);
    const choices: Record<string, IAutoMovieModelChoice> = {};
    for (const name of names) choices[name] = {
      options: { x: { bands: { [name]: figures(0.5, 1) } }, y: { bands: { [name]: figures(1, 3) } } },
    };
    // The first axis needs a fallback, so its size stays outside its range to the end.
    choices.k00 = { options: { only: {
      bands: { k00: figures(0.5, 1) },
      limits: { k00: {
        unit: "m", minimum: 0, source: "shelf",
        get maximum(): number {
          ++limitReads;
          return 9;
        },
      } },
    } } };
    const result = drawModel({
      family: "rack", unseeded: "midpoint", choices,
      units: Object.fromEntries(names.map((name) => [name, "m" as const])),
      fixed: Object.fromEntries(names.map((name) => [name, 2])),
    });
    assert.ok(result.success, JSON.stringify(result));
    assert.deepEqual(result.value.provenance.models,
      Object.fromEntries(names.map((name, i) => [name, i === 0 ? "only" : "y"])));
    assert.deepEqual(result.warnings?.map(({ segments }) => segments), [["fixed", "k00"]]);
    return { limitReads, rowReads };
  };
  const few = counted(8);
  const many = counted(16);
  // Judging the settled first axis for each later one would read its limit once more for each.
  assert.equal(many.limitReads, few.limitReads);
  assert.ok(few.limitReads <= 8, `${few.limitReads} reads`);
  // One option of the first axis and two of each other one.
  assert.deepEqual([few.rowReads, many.rowReads], [15, 31]);
});
