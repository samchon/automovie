import type { IAutoMovieChoiceCondition } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { holdsChoice } from "./holdsChoice";

const read = (
  chosen: Readonly<Record<string, string>>,
  when: IAutoMovieChoiceCondition | readonly IAutoMovieChoiceCondition[] | undefined,
) => {
  const told: (readonly [string, string, readonly (string | number)[], unknown])[] = [];
  const stands: boolean = holdsChoice(chosen, when, ({ finding }) => {
    const { producer, kind, segments, value } = finding("model.bind", ["groups", 2]);
    told.push([producer, kind, segments, value]);
  });
  return { stands, told };
};

test("every fault of a list is told in its order, also after a test that does not hold", (): void => {
  const when: readonly IAutoMovieChoiceCondition[] = [
    { axis: "roof", option: "flat" },
    { axis: "body", option: "wood" },
    { axis: "body", option: ["wood", "steel"] },
    { axis: "body", option: ["brass", "steel"] },
    { axis: "door", option: [] },
    { axis: "sill", option: "low" },
  ];
  const faults = [
    ["model.bind", "reference", ["groups", 2, "when", 0, "axis"], "roof"],
    ["model.bind", "unsupported", ["groups", 2, "when", 3, "option"], "brass, steel"],
    ["model.bind", "unsupported", ["groups", 2, "when", 4, "option"], ""],
    ["model.bind", "reference", ["groups", 2, "when", 5, "axis"], "sill"],
  ];
  // The faults lie in the condition, so they do not depend on the option that is chosen.
  for (const body of ["steel", "wood", "steel"])
    assert.deepEqual(read({ body, door: "left" }, when), { stands: false, told: faults });
  assert.deepEqual(read({ body: "wood" }, when[0]), {
    stands: false,
    told: [["model.bind", "reference", ["groups", 2, "when", "axis"], "roof"]],
  });
  // An inherited name is no choice.
  assert.deepEqual(read({ body: "wood" }, { axis: "toString", option: "wood" }).told.length, 1);
});

test("two tests of one axis hold for the options that both name", (): void => {
  const when: readonly IAutoMovieChoiceCondition[] = [
    { axis: "body", option: ["wood", "steel"] },
    { axis: "size", option: "tall" },
    { axis: "body", option: ["steel", "brass"] },
  ];
  // By hand: only a tall one of steel meets all three. The others break a test and are no fault.
  for (const [body, size, stands] of [
    ["steel", "tall", true],
    ["wood", "tall", false],
    ["brass", "tall", false],
    ["steel", "low", false],
    ["steel", "tall", true],
  ] as const)
    assert.deepEqual(read({ body, size }, when), { stands, told: [] });
});

test("an axis tested once reads its options up to the chosen one, however many there are", (): void => {
  const count = (axes: number, options: number, repeated: boolean): number => {
    let reads: number = 0;
    const list = (): readonly string[] =>
      new Proxy(Array.from({ length: options }, (_, i) => `o${i}`), {
        get: (target, key, self): unknown => {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, self);
        },
      });
    const names: readonly string[] = Array.from({ length: axes }, (_, i) => (repeated ? "a0" : `a${i}`));
    const chosen: Readonly<Record<string, string>> = Object.fromEntries(names.map((name) => [name, "o0"]));
    assert.deepEqual(read(chosen, names.map((axis) => ({ axis, option: list() }))), { stands: true, told: [] });
    return reads;
  };
  for (const axes of [4, 8])
    for (const options of [8, 16]) {
      assert.equal(count(axes, options, false), axes);
      // Tests of one axis have to compare their lists, so each after the first reads all of its own.
      assert.ok(count(axes, options, true) >= (axes - 1) * options);
    }
  assert.deepEqual(read(new Proxy({}, { getOwnPropertyDescriptor: () => assert.fail() }), undefined), {
    stands: true,
    told: [],
  });
});
