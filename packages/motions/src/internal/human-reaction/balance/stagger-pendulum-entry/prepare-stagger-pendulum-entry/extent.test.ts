import { assert, test } from "../../../../../../../../tooling/test-runner/src/support/unit";
import { extent } from "./extent";

const placement = (ankle: { x: number; y: number; z: number }) =>
  ({ ankle }) as unknown as Parameters<typeof extent>[1]["left"];

test("takes the larger sole's span along the axis, wherever the ankle stands", () => {
  const outlines = {
    left: [{ x: -0.05, y: 0, z: -0.06 }, { x: 0.05, y: 0, z: 0.2 }, { x: 0, y: 0, z: 0.1 }],
    right: [{ x: 1.04, y: 0, z: -0.05 }, { x: 0.96, y: 0, z: 0.19 }],
  };
  const entered = { left: placement({ x: 0, y: 0.08, z: 0 }), right: placement({ x: 7, y: 0.08, z: 3 }) };
  assert.ok(Math.abs(extent(outlines, entered, { x: 0, y: 0, z: 1 }) - 0.26) < 1e-12);
  assert.ok(Math.abs(extent(outlines, entered, { x: 1, y: 0, z: 0 }) - 0.1) < 1e-12);
});
