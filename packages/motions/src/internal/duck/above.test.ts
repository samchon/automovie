import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { above } from "./above";

describe("above", () => {
  const at = { x: 3, y: 2, z: -1 };

  test("points along the frame's -Y", () => {
    assert.ok(vclose(above({ position: at, rotation: { x: 0, y: 0, z: 0, w: 1 } }), { x: 0, y: -1, z: 0 }, 1e-12));
  });

  test("points up for an underside whose +Y faces down, and turns with the frame", () => {
    // A half turn about X puts the frame's +Y downward, the underside of a lintel.
    assert.ok(vclose(above({ position: at, rotation: { x: 1, y: 0, z: 0, w: 0 } }), { x: 0, y: 1, z: 0 }, 1e-12));
    // A quarter turn about Z carries -Y to +X.
    const h: number = Math.SQRT1_2;
    assert.ok(vclose(above({ position: at, rotation: { x: 0, y: 0, z: h, w: h } }), { x: 1, y: 0, z: 0 }, 1e-12));
  });

  test("returns a unit direction whatever the frame's position", () => {
    const up = above({ position: { x: 100, y: -50, z: 7 }, rotation: { x: 0.2, y: -0.3, z: 0.1, w: 0.927 } });
    assert.ok(Math.abs(Math.hypot(up.x, up.y, up.z) - 1) < 1e-12);
  });
});
