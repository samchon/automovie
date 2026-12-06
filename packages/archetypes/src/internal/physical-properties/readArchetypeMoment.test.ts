import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readArchetypeMoment } from "./readArchetypeMoment";

test("reads a physical model's moment about an offset axis by the parallel-axis theorem", (): void => {
  // A 2 kg body with Izz = 4 about its centre, read about a +Z axis 1 m away: 4 + 2·1².
  const moment: number = readArchetypeMoment(
    { archetype: "sample" },
    { mass: 2, centerOfMass: { x: 0, y: 0, z: 0 }, inertia: { xx: 2, yy: 3, zz: 4, xy: 0, xz: 0, yz: 0 } },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 0, z: 1 },
  );
  assert.ok(Math.abs(moment - 6) <= 1e-12);
});

test("refuses a visual-only model, which has no moment", (): void => {
  assert.throws(() => readArchetypeMoment({ archetype: "decal" }, null, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), {
    name: "AutoMovieArchetypeRefusal",
    archetype: "decal",
    axis: "body",
    value: null,
  });
});
