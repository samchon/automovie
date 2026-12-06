import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { humanCarriedWristCircle } from "./humanCarriedWristCircle";

const point = { x: 0, y: 1, z: 0 };
const normal = { x: 0, y: 2, z: 0 };

test("measures the gap between the wrist's and the shoulder's circles about the normal through the point", () => {
  // Wrist 0.1 out at the point's height; shoulder 0.3 out and 0.4 up: radial gap 0.2, axial 0.4.
  const circle = humanCarriedWristCircle(point, normal, { x: 0.1, y: 1, z: 0 }, { x: 0.3, y: 1.4, z: 0 });
  assert.ok(nclose(circle.distance, Math.hypot(0.4, 0.2), 1e-12));
  assert.ok(nclose(circle.degrees, 0, 1e-12));
});

test("turns from the wrist's radius to the shoulder's about the normal, positive counterclockwise", () => {
  const circle = humanCarriedWristCircle(point, normal, { x: 0.1, y: 1, z: 0 }, { x: 0, y: 1, z: -0.1 });
  assert.ok(nclose(circle.degrees, 90, 1e-9));
  assert.ok(nclose(circle.distance, 0, 1e-12));
});
