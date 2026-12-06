import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeRoundabout } from "../../architecture/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { discRoundaboutArchetype } from "./discRoundaboutArchetype";

test("sets four grab bars a quarter turn apart, 0.1 m inboard of the rim and 0.7 m over the deck", (): void => {
  const disc = discRoundaboutArchetype({ dimensions: { radius: 1.5, height: 0.3 } });
  const ids: readonly AutoMovieArchetypeRoundabout.DiscAffordance[] = ["bar0", "bar1", "bar2", "bar3"];
  for (const [k, id] of ids.entries()) {
    const bar = disc.affordance(id).frame;
    const angle: number = (k * Math.PI) / 2;
    const { x, y, z } = bar.translation;
    // Quarter turns from +Z toward +X, 1.4 m out.
    assert.ok(Math.hypot(x - 1.4 * Math.sin(angle), y - 1, z - 1.4 * Math.cos(angle)) <= 1e-12, id);
    // Each bar's contact faces out (+Y) along its radius, its line (+X) upright.
    const out = AutoMovieArchetypeFrame.axis(bar, "y");
    const along = AutoMovieArchetypeFrame.axis(bar, "x");
    assert.ok(Math.hypot(along.x, along.y - 1, along.z) <= 1e-12, id);
    assert.ok(Math.hypot(out.x - Math.sin(angle), out.y, out.z - Math.cos(angle)) <= 1e-12, id);
  }
  assert.deepEqual(disc.affordance("platform").frame.translation, { x: 0, y: 0.3, z: 0 });
});

test("weighs the deck at 60 kg a square metre", (): void => {
  const disc = discRoundaboutArchetype({ dimensions: { radius: 2, height: 0.3 } });
  assert.ok(Math.abs(disc.properties.mass - 60 * Math.PI * 4) <= 1e-9);
  assert.equal(disc.dimensions.mass, disc.properties.mass);
});
