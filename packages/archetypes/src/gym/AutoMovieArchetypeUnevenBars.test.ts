import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeUnevenBars as Bars } from "../index";

test("uneven bars place grips along the rail axes at the authored inner separation", (): void => {
  const diameter: number = 0.0392;
  const length: number = 2.39;
  const lowHeight: number = 1.74;
  const highHeight: number = 2.56;
  for (const diagonal of [1.4, 1.7]) {
    const bars = Bars.create({ diagonal, lowHeight, highHeight, diameter, length });
    const low = bars.affordance("lowBar").frame.translation;
    const high = bars.affordance("highBar").frame.translation;
    assert.ok(low.z < 0 && high.z > 0);
    near(low.z + high.z, 0);
    near(Math.hypot(high.y - low.y, high.z - low.z) - diameter, diagonal);

    const shapes = bars.shapes();
    for (const [id, height] of [["lowBar", lowHeight], ["highBar", highHeight]] as const) {
      const rail = shapes.find((shape) => shape.id === id);
      assert.ok(rail?.kind === "capsule", id);
      const grip = bars.affordance(id);
      const axis = AutoMovieEngineQuaternion.rotateVector(rail.transform.rotation, { x: 0, y: 1, z: 0 });
      near(Math.hypot(axis.x - 1, axis.y, axis.z), 0);
      const at = rail.transform.position;
      const contact = grip.frame.translation;
      near(Math.hypot(at.x - contact.x, at.y - contact.y, at.z - contact.z), 0);
      near(rail.transform.position.y + rail.radius, height);
      near(2 * rail.radius, diameter);
      near(2 * (rail.halfLength + rail.radius), length);
      near(grip.aperture!, diameter);
    }
  }
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `Expected ${expected}, got ${actual}`);
}
