import type { IAutoMovieMotionCatenary } from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionCatenary as Catenary } from "../index";

const FROM = { x: 0, y: 2, z: 0 };
const RISE = Math.cosh(2) - Math.cosh(1);
const SPAN: IAutoMovieMotionCatenary.IProps = {
  from: FROM,
  to: { x: 1.8, y: 2 + RISE, z: 2.4 },
  length: Math.sinh(1) + Math.sinh(2),
};
const TOLERANCE = 1e-12;

describe("AutoMovieEngineMotionCatenary.prepare", () => {
  test("reads a catenary by arc distance after clamped endpoint reads", () => {
    const curve = prepare(SPAN);
    const arc = Math.sinh(1) + Math.sinh(0.5);
    assert.equal(curve.taut, false);
    assert.equal(curve.length, SPAN.length);
    assert.ok(nclose(curve.parameter, 1, TOLERANCE));
    assert.ok(vclose(curve.lowest, { x: 0.6, y: 3 - Math.cosh(1), z: 0.8 }, TOLERANCE));
    assert.ok(vclose(curve.point(SPAN.length + 0.5), SPAN.to, 0));
    assert.ok(vclose(curve.point(-0.5), FROM, 0));
    assert.ok(
      vclose(curve.point(arc), { x: 0.9, y: 2 + Math.cosh(0.5) - Math.cosh(1), z: 1.2 }, TOLERANCE),
    );
    assert.ok(
      vclose(
        curve.tangent(arc),
        { x: 0.6 / Math.cosh(0.5), y: Math.tanh(0.5), z: 0.8 / Math.cosh(0.5) },
        TOLERANCE,
      ),
    );
  });

  test("mirrors arc distance under reversal and scales the radius with the span", () => {
    const arc = Math.sinh(1) + Math.sinh(0.5);
    const drop = Math.cosh(0.5) - Math.cosh(1);
    const reverse = prepare({ from: SPAN.to, to: FROM, length: SPAN.length });
    const scaled = prepare({
      from: { x: 4, y: 4, z: 7 },
      to: { x: 7.6, y: 4 + 2 * RISE, z: 11.8 },
      length: 2 * SPAN.length,
    });
    const reverseArc = SPAN.length - arc;
    assert.ok(vclose(reverse.point(reverseArc), { x: 0.9, y: 2 + drop, z: 1.2 }, TOLERANCE));
    assert.ok(
      vclose(
        reverse.tangent(reverseArc),
        { x: -0.6 / Math.cosh(0.5), y: -Math.tanh(0.5), z: -0.8 / Math.cosh(0.5) },
        TOLERANCE,
      ),
    );
    assert.ok(nclose(scaled.parameter, 2, TOLERANCE));
    assert.ok(vclose(scaled.point(2 * arc), { x: 5.8, y: 4 + 2 * drop, z: 9.4 }, TOLERANCE));
  });

  test("uses the endpoint as the lowest point when the vertex lies outside the span", () => {
    const curve = prepare({
      from: FROM,
      to: { x: 2, y: 2 + Math.cosh(3) - Math.cosh(1), z: 0 },
      length: Math.sinh(3) - Math.sinh(1),
    });
    assert.ok(nclose(curve.parameter, 1, 1e-11));
    assert.deepEqual(curve.lowest, FROM);
  });

  test("reads a taut line and takes the upward tangent at a doubled fold", () => {
    const to = { x: 3, y: -2, z: 0 };
    const taut = prepare({ from: FROM, to, length: 5 });
    assert.equal(taut.taut, true);
    assert.equal(taut.parameter, Infinity);
    assert.ok(vclose(taut.point(2), { x: 1.2, y: 0.4, z: 0 }, TOLERANCE));
    assert.ok(vclose(taut.tangent(0), { x: 0.6, y: -0.8, z: 0 }, TOLERANCE));
    assert.deepEqual(taut.lowest, to);

    const fold = prepare({ from: FROM, to: { x: 0, y: 0, z: 0 }, length: 4 });
    assert.equal(fold.parameter, 0);
    assert.deepEqual(fold.lowest, { x: 0, y: -1, z: 0 });
    assert.deepEqual(fold.point(1), { x: 0, y: 1, z: 0 });
    assert.deepEqual(fold.tangent(1), { x: 0, y: -1, z: 0 });
    assert.deepEqual(fold.point(3.5), { x: 0, y: -0.5, z: 0 });
    assert.deepEqual(fold.tangent(3), { x: 0, y: 1, z: 0 });
  });

  test("identifies length, span and precision limits", () => {
    const cases = [
      [{ ...SPAN, length: 0 }, "length"],
      [{ from: FROM, to: { x: 3, y: -2, z: 0 }, length: 4 }, "span"],
      [
        { from: { x: 0, y: 0, z: 0 }, to: { x: Number.MIN_VALUE, y: 0, z: 0 }, length: 2 },
        "precision",
      ],
    ] as const;
    for (const [props, type] of cases) {
      const result = Catenary.prepare(props);
      assert.ok(!result.success);
      assert.equal(result.type, type);
      assert.equal(result.axis, "length");
      if (result.type !== "precision") assert.equal(result.value, props.length);
      if (result.type === "span") {
        assert.equal(result.feasible?.minimum, 5);
        assert.equal(result.feasible?.unit, "m");
      }
    }
  });
});

function prepare(props: IAutoMovieMotionCatenary.IProps): Catenary.ICurve {
  const result = Catenary.prepare(props);
  assert.ok(result.success);
  return result.value;
}
