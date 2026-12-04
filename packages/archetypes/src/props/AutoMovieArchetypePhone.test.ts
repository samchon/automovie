import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypePhone as Phone } from "../index";

test("phone glass covers 94 percent of each axis of the front face", (): void => {
  for (const [width, height, thickness] of [
    [0.0642, 0.1315, 0.00564],
    [0.078, 0.1634, 0.00875],
  ] as const) {
    const phone = Phone.create({ width, height, thickness });
    const body = phone.shapes().find((shape) => shape.id === "body");
    assert.ok(body?.kind === "box");
    const { x, y, z } = body.halfExtents;
    assert.ok(Math.hypot(x - width / 2, y - height / 2, z - thickness / 2) <= 1e-9);

    const screen = phone.affordance("screen");
    const at = screen.frame.translation;
    assert.ok(Math.hypot(at.x, at.y - height / 2, at.z - thickness / 2) <= 1e-9);
    assert.ok(Math.abs(screen.width! - 0.94 * width) <= 1e-9);
    assert.ok(Math.abs(screen.depth! - 0.94 * height) <= 1e-9);
    const center = body.transform.position;
    assert.ok(Math.hypot(at.x - center.x, at.y - center.y, at.z - center.z - z) <= 1e-9);
  }
});
