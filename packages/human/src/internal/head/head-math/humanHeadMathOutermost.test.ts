import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathOutermost } from "./humanHeadMathOutermost";

test("Outermost head root from inside a disc is its radius along the ray", () => {
  // A disc of radius 10 centred at the ray's origin: h(r) = r / 10.
  const r: number = humanHeadMathOutermost((t: number): number => t / 10, 20);
  assert.ok(Math.abs(r - 10) < 1e-9);
  assert.ok(r <= 10);
});

test("Outermost head root grows its bracket past a short reach", () => {
  const r: number = humanHeadMathOutermost((t: number): number => t / 50, 3);
  assert.ok(Math.abs(r - 50) < 1e-9);
});

test("Outermost head root from outside a disc is its far crossing", () => {
  // A disc of radius 5 centred 20 along the ray: crossings at 15 and 25.
  const h = (t: number): number => Math.abs(t - 20) / 5;
  const r: number = humanHeadMathOutermost(h, 40);
  assert.ok(Math.abs(r - 25) < 1e-9);
});

test("Outermost head root is zero when the ray misses the body", () => {
  // A disc of radius 5 centred 8 off the ray's line.
  const h = (t: number): number => Math.hypot(t - 20, 8) / 5;
  assert.equal(humanHeadMathOutermost(h, 40), 0);
});
