import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { raiseBoom } from "../internal/test/raiseBoom";
import { AutoMovieKinematicsBaseChecking } from "./AutoMovieKinematicsBaseChecking";

describe("What a movement does not meet", (): void => {
  const check = (highest: number, more: Partial<AutoMovieKinematicsBaseChecking.IProps> = {}): AutoMovieKinematicsBaseChecking.IChecked =>
    acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...raiseBoom(highest), ...more }));

  test("a movement within every range asks for no solve and is proven", (): void => {
    const { violations, spans, holds } = check(20);
    assert.equal(violations.length, 0);
    assert.equal(spans.length, 0);
    assert.ok(holds.some((one) => one.of.type === "limit" && one.of.part === "boom" && one.by === "proof"));
  });

  test("a range that is left is named with its seconds and its amount", (): void => {
    const { violations } = check(60);
    const [found] = violations;
    assert.equal(violations.length, 1);
    assert.ok(found && found.of.type === "limit" && found.of.part === "boom");
    assert.ok(Math.abs(found.worst - 3) < 1e-3);
    assert.ok(Math.abs(Math.abs(found.remains.value) - 15) < 1e-6);
    const half: number = 3 * Math.sqrt(1 - 65 / 80);
    assert.ok(found.interval.start <= 3 - half && found.interval.start > 3 - half - 0.05);
  });

  test("one coordinate beyond its range opens that coordinate alone", (): void => {
    const [span, ...others] = check(60).spans;
    assert.ok(span && others.length === 0);
    assert.deepEqual(span.unknowns.map((one) => [one.body, one.root, [...one.coordinates]]), [[1, false, [1]]]);
    assert.ok(span.interval.start < span.violated.start && span.interval.end > span.violated.end);
    assert.ok(span.seconds.length <= 3 && span.seconds.includes(span.worst));
    assert.ok(Number.isInteger(span.price) && span.price > 0);
  });

  test("how far a range is left changes the open set in nothing", (): void => {
    const open = (highest: number): readonly (readonly [number, boolean, readonly number[]])[] =>
      check(highest).spans.flatMap((span) => span.unknowns.map((one) => [one.body, one.root, [...one.coordinates]] as const));
    for (const highest of [46, 50, 90]) assert.deepEqual(open(highest), open(60));
  });

  test("a fault of a few milliseconds is found", (): void => {
    assert.equal(check(45.00001).violations.length, 1);
  });

  test("what did not change is not looked at again", (): void => {
    const other = { unknown: { body: 1, root: false, coordinates: Int32Array.of(2) }, interval: { start: 0, end: 1 } };
    assert.equal(check(60, { changed: [other] }).violations.length, 0);
    const same = { ...other, unknown: { ...other.unknown, coordinates: Int32Array.of(1) }, interval: { start: 2, end: 4 } };
    assert.equal(check(60, { changed: [same] }).violations.length, 1);
  });
});
