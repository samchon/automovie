import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRowChoice } from "./IRowChoice";
import { choiceOf } from "./choiceOf";
import { excludes } from "./excludes";

const OPTION: IRowChoice = { field: "when", variable: "axis", admits: "option" };
const SIGN: IRowChoice = { field: "when", variable: "figure", admits: "positive" };

const small = { axis: "size", option: "small" };
const large = { axis: "size", option: "large" };
const either = { axis: "size", option: ["small", "large"] };
const plain = { axis: "style", option: "plain" };
const ornate = { axis: "style", option: "ornate" };
const lap = { figure: "lap", positive: true };

test.each([
  ["two options of one axis", OPTION, small, large, true],
  ["one option twice", OPTION, small, small, false],
  ["options of two axes", OPTION, small, plain, false],
  ["a row without a condition", OPTION, undefined, large, false],
  ["an empty list, which always holds", OPTION, [], large, false],
  ["lists that differ on one axis", OPTION, [small, plain], [small, ornate], true],
  ["a list and one test of it", OPTION, [small, plain], plain, false],
  ["a list and another option of one of its axes", OPTION, [small, plain], large, true],
  ["several options with one in common", OPTION, either, large, false],
  ["several options with none in common", OPTION, either, { axis: "size", option: ["huge", "tiny"] }, true],
  ["the signs of one figure", SIGN, lap, { figure: "lap", positive: false }, true],
  ["the signs of two figures", SIGN, lap, { figure: "hem", positive: false }, false],
  ["what is no condition", OPTION, lap, large, false],
] as const)("%s", (_, choice, left, right, expected): void => {
  const [first, second] = [left, right].map((when) => choiceOf(choice, { when }));
  assert.equal(excludes(first!, second!), expected);
  assert.equal(excludes(second!, first!), expected);
});

test("a test and every option must occupy an own slot", () => {
  const inherited = (value: unknown) => {
    const array = new Array<unknown>(1);
    const prototype = Object.create(Array.prototype);
    Object.defineProperty(prototype, 0, { get() { throw new Error("read inherited slot"); } });
    Object.setPrototypeOf(array, prototype);
    array.push(value);
    return array;
  };
  const when = inherited({ axis: "size", option: inherited("small") });
  assert.deepEqual([...choiceOf(OPTION, { when })], [["size", new Set(["small"])]]);
  assert.equal(choiceOf(OPTION, { when: Object.create(small) }).size, 0);
  assert.equal(choiceOf(OPTION, Object.create({ when: small })).size, 0);
});

test("tests of one variable admit what all of them admit", (): void => {
  const admitted = (when: unknown): readonly unknown[] => [...choiceOf(OPTION, { when }).get("size")!];
  assert.deepEqual(admitted([either, large]), ["large"]);
  assert.deepEqual(admitted([small, large]), []);
  assert.deepEqual(admitted({ axis: "size", option: [] }), []);
  assert.equal(choiceOf(undefined, { when: small }).size, 0);
});
