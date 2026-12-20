import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { at } from "./at";

describe("at", () => {
  test("is the identity without a map", () => {
    assert.equal(at(undefined, -3.5), -3.5);
  });

  test("takes the signed square root distance from a root pole", () => {
    assert.equal(at({ type: "root", pole: 1, end: "bottom" }, 5), 2);
    assert.equal(at({ type: "root", pole: 1, end: "top" }, -8), -3);
    assert.equal(at({ type: "root", pole: 1, end: "bottom" }, 1), 0);
  });

  test("maps an angle span by 2 asin(sqrt(share)) from the nearer end", () => {
    const angle = { type: "angle" as const, bottom: 0, top: 4 };
    assert.equal(at(angle, 0), 0);
    assert.ok(Math.abs(at(angle, 2) - Math.PI / 2) < 1e-15);
    assert.equal(at(angle, 4), Math.PI);
    assert.ok(Math.abs(at(angle, 1) - Math.PI / 3) < 1e-15);
    assert.ok(Math.abs(at(angle, 3) - (2 * Math.PI) / 3) < 1e-15);
  });

  test("reads a station within the relative tolerance as the endpoint", () => {
    const angle = { type: "angle" as const, bottom: 0, top: 4 };
    assert.equal(at(angle, -1e-12), 0);
    assert.equal(at({ type: "root", pole: 1, end: "bottom" }, 1 - 1e-13), 0);
  });

  test("reads a station a hundredth past an end as that end and refuses one farther", () => {
    assert.equal(at({ type: "angle", bottom: 0, top: 4 }, -0.01), 0);
    assert.equal(at({ type: "root", pole: 10, end: "bottom" }, 9.99), 0);
    assert.equal(at({ type: "root", pole: 10, end: "bottom" }, 10 - 1e-14), 0);
    assert.throws(() => at({ type: "root", pole: 10, end: "bottom" }, 9), /past the bottom root pole 10/);
    assert.throws(() => at({ type: "angle", bottom: 0, top: 4 }, -1), /outside the angle parameter \[0, 4\]/);
  });

  test("refuses a farther station with its domain", () => {
    assert.throws(
      () => at({ type: "angle", bottom: 0, top: 4 }, 5),
      /station 5 lies outside the angle parameter \[0, 4\]/,
    );
    assert.throws(
      () => at({ type: "root", pole: 1, end: "top" }, 2),
      /station 2 lies past the top root pole 1/,
    );
  });
});
