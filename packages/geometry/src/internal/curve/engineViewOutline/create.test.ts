import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { create } from "./create";

describe("create", () => {
  test("prepares the natural spline of copied knots on the identity parameter", () => {
    const knots = [
      { site: "a", station: 0, value: 0 },
      { site: "b", station: 1, value: 2 },
    ];
    const result = create({ knots });
    assert.ok(result.success);
    assert.deepEqual(result.value.domain, [0, 1]);
    assert.equal(result.value.parameter, undefined);
    assert.deepEqual(result.value.spline, { xs: [0, 1], ys: [0, 2], curvatures: [0, 0] });
    assert.equal(result.value.hermite, undefined);
    assert.notEqual(result.value.knots[0], knots[0]);
  });

  test("infers an angle parameter between two poles", () => {
    const result = create(
      {
        knots: [
          { site: "low", station: 0, value: 0 },
          { site: "mid", station: 0.5, value: 1 },
          { site: "high", station: 1, value: 0 },
        ],
      },
      { bottom: 0, top: 1 },
    );
    assert.ok(result.success);
    assert.deepEqual(result.value.parameter, { type: "angle", bottom: 0, top: 1 });
    assert.deepEqual(Object.keys(result.value.spline).sort(), ["curvatures", "xs", "ys"]);
    const [x0, x1, x2] = result.value.spline.xs;
    assert.equal(x0, 0);
    assert.ok(Math.abs(x1! - Math.PI / 2) < 1e-15);
    assert.equal(x2, Math.PI);
  });

  test("refuses fewer than two increasing knots", () => {
    const result = create({ knots: [{ site: "a", station: 0, value: 1 }] });
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    assert.ok(!result.success && result.errors[0]?.contract === "outline");
    const unordered = create({
      knots: [
        { site: "a", station: 1, value: 0 },
        { site: "b", station: 0, value: 0 },
      ],
    });
    assert.ok(!unordered.success && unordered.errors[0]?.contract === "outline");
  });

  test("refuses a nonzero pole knot and crossed poles", () => {
    const knots = [
      { site: "a", station: 0, value: 1 },
      { site: "b", station: 1, value: 1 },
    ];
    const nonzero = create({ knots }, { bottom: 0 });
    assert.ok(!nonzero.success && nonzero.errors[0]?.contract === "pole knot");
    const crossed = create(
      {
        knots: [
          { site: "a", station: 0, value: 0 },
          { site: "b", station: 1, value: 0 },
        ],
      },
      { bottom: 1, top: 0 },
    );
    assert.ok(!crossed.success && crossed.errors[0]?.contract === "pole knot");
  });

  test("reports the independent faults of one outline together and in order", () => {
    // A nonzero pole knot, a parameter about the other end and a crossed range.
    const faulty = create(
      {
        knots: [
          { site: "a", station: 0, value: 1 },
          { site: "b", station: 1, value: 1 },
        ],
        parameter: { type: "root", pole: 1, end: "top" },
        range: { minimum: 2, maximum: 1 },
      },
      { bottom: 0 },
    );
    assert.ok(!faulty.success);
    assert.deepEqual(
      faulty.errors.map(({ contract, reason }) => [contract, reason]),
      [
        ["pole knot", "its bottom knot a@0=1 is not 0 at the pole station 0"],
        ["pole parameter", "the explicit source parameter does not match the closing part's pole parameter"],
        ["outline", "source range needs ordered bounds or null unbounded sides"],
      ],
    );
    // Unordered knots have no terminal knot to judge at the pole.
    const unordered = create(
      {
        knots: [
          { site: "a", station: 1, value: 1 },
          { site: "b", station: 0, value: 1 },
        ],
        range: { minimum: 2, maximum: 1 },
      },
      { bottom: 0 },
    );
    assert.ok(!unordered.success);
    assert.deepEqual(unordered.errors.map(({ contract }) => contract), ["outline", "outline"]);
  });

  test("refuses an explicit parameter that disagrees with the pole", () => {
    const result = create(
      {
        knots: [
          { site: "a", station: 0, value: 0 },
          { site: "b", station: 1, value: 1 },
        ],
        parameter: { type: "root", pole: 0, end: "top" },
      },
      { bottom: 0 },
    );
    assert.ok(!result.success && result.errors[0]?.contract === "pole parameter");
  });

  test("admits knots within the tolerance of the declared range and pole and refuses beyond it", () => {
    const knots = (values: readonly number[]) =>
      [0, 1, 2].map((i: number) => ({ site: `source.${i}`, station: i, value: values[i]! }));
    const range = { minimum: 0, maximum: 100 };
    assert.ok(create({ knots: knots([0, 50, 100.1]), range }).success, "range 100.1");
    const over = create({ knots: knots([0, 50, 101]), range });
    assert.ok(!over.success && over.errors.some((e) => e.contract === "outline" && e.reason.includes("outside its declared range")));
    const pole = create({ knots: knots([5, 10, -3.552713678800501e-15]) }, { top: 2 });
    assert.ok(pole.success, "pole -3.55e-15");
    const off = create({ knots: knots([5, 10, 0.5]) }, { top: 2 });
    assert.ok(!off.success && off.errors.some((e) => e.contract === "pole knot" && e.reason.includes("is not 0 at the pole station")));
  });

  test("refuses natural spline coefficients that overflow", () => {
    const huge: number = Number.MAX_VALUE / 4;
    const cubic = create({
      knots: [
        { site: "left", station: 0, value: huge },
        { site: "middle", station: 1, value: -huge },
        { site: "right", station: 2, value: huge },
      ],
    });
    assert.ok(!cubic.success && cubic.errors.some((e) => e.contract === "outline" && e.reason.includes("unrepresentable")));
  });

  test("builds a Hermite curve only when a jet or range is declared", () => {
    const result = create({
      knots: [
        { site: "a", station: 0, value: 0, jet: { first: 1, second: null } },
        { site: "b", station: 1, value: 1 },
      ],
    });
    assert.ok(result.success && result.value.hermite !== undefined);
    // An authored first derivative is divided by the whole span 1.
    assert.equal(result.success && result.value.hermite!.first[0], 1);
  });
});
