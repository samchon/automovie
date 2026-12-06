import type { IAutoMovieMotionCatenary } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import type { AutoMovieEngineMotionCatenary } from "../../motion/AutoMovieEngineMotionCatenary";
import { catenaryPrepare } from "./catenaryPrepare";

describe("catenaryPrepare", () => {
  // y = cosh x on x ∈ [1, 2] along the horizontal (0.6, 0, 0.8) gives arc sinh 1 + sinh 2 and parameter 1.
  const FROM = { x: 0, y: 2, z: 0 };
  const RISE: number = Math.cosh(2) - Math.cosh(1);
  const SPAN: IAutoMovieMotionCatenary.IProps = {
    from: FROM,
    to: { x: 1.8, y: 2 + RISE, z: 2.4 },
    length: Math.sinh(1) + Math.sinh(2),
  };
  const TOLERANCE: number = 1e-12;
  const prepare = (props: IAutoMovieMotionCatenary.IProps): AutoMovieEngineMotionCatenary.ICurve => {
    const result = catenaryPrepare(props);
    assert.ok(result.success);
    return result.value;
  };

  test("reads a catenary by arc distance after clamped endpoint reads", () => {
    const curve = prepare(SPAN);
    const arc: number = Math.sinh(1) + Math.sinh(0.5);
    assert.equal(curve.taut, false);
    assert.equal(curve.length, SPAN.length);
    assert.ok(nclose(curve.parameter, 1, TOLERANCE));
    assert.ok(vclose(curve.lowest, { x: 0.6, y: 3 - Math.cosh(1), z: 0.8 }, TOLERANCE));
    assert.ok(vclose(curve.point(SPAN.length + 0.5), SPAN.to, 0));
    assert.ok(vclose(curve.point(-0.5), FROM, 0));
    assert.ok(vclose(curve.point(arc), { x: 0.9, y: 2 + Math.cosh(0.5) - Math.cosh(1), z: 1.2 }, TOLERANCE));
    assert.ok(
      vclose(curve.tangent(arc), { x: 0.6 / Math.cosh(0.5), y: Math.tanh(0.5), z: 0.8 / Math.cosh(0.5) }, TOLERANCE),
    );
  });

  test("mirrors arc distance under reversal and scales the parameter with the span", () => {
    const arc: number = Math.sinh(1) + Math.sinh(0.5);
    const drop: number = Math.cosh(0.5) - Math.cosh(1);
    const reverse = prepare({ from: SPAN.to, to: FROM, length: SPAN.length });
    const scaled = prepare({ from: { x: 4, y: 4, z: 7 }, to: { x: 7.6, y: 4 + 2 * RISE, z: 11.8 }, length: 2 * SPAN.length });
    const reverseArc: number = SPAN.length - arc;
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

  test("chooses a taut line at the chord length and a doubled fold over a vertical span", () => {
    const taut = prepare({ from: FROM, to: { x: 3, y: -2, z: 0 }, length: 5 });
    assert.equal(taut.taut, true);
    const fold = prepare({ from: FROM, to: { x: 0, y: 0, z: 0 }, length: 4 });
    assert.equal(fold.parameter, 0);
    assert.deepEqual(fold.lowest, { x: 0, y: -1, z: 0 });
  });

  test("identifies length, span and precision limits", () => {
    const cases: [IAutoMovieMotionCatenary.IProps, string][] = [
      [{ ...SPAN, length: 0 }, "length"],
      [{ from: FROM, to: { x: 3, y: -2, z: 0 }, length: 4 }, "span"],
      [{ from: { x: 0, y: 0, z: 0 }, to: { x: Number.MIN_VALUE, y: 0, z: 0 }, length: 2 }, "precision"],
    ];
    for (const [props, type] of cases) {
      const result = catenaryPrepare(props);
      assert.ok(!result.success);
      assert.equal(result.type, type);
      assert.equal(result.axis, "length");
      if (result.type !== "precision") assert.equal(result.value, props.length);
      if (result.type === "span") {
        assert.equal(result.feasible?.minimum, 5);
        assert.equal(result.feasible?.unit, "m");
      }
    }
    const far = catenaryPrepare({ from: { x: -1e308, y: 0, z: 0 }, to: { x: 1e308, y: 0, z: 0 }, length: 1 });
    assert.ok(!far.success && far.type === "span" && far.axis === "span");
  });
});
