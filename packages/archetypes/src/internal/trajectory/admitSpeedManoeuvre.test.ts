import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitSpeedManoeuvre } from "./admitSpeedManoeuvre";

// A walk of 1 to 2 m/s at a quarter radian a second: radii 4 to 8 m keep it.
const WALK = { minimum: 1, maximum: 2 };

test("admits the radii from minimum / omega to maximum / omega less the line's width, ends included", (): void => {
  for (const radius of [4, 6, 8]) admitSpeedManoeuvre("horse", "radius", radius, 0.25, WALK, 0);
  admitSpeedManoeuvre("horse", "radius", 6.5, 0.25, WALK, 1.5);
});

test("refuses a radius outside them, naming the range", (): void => {
  for (const [radius, width] of [
    [3.9, 0],
    [8.1, 0],
    [6.6, 1.5],
  ] satisfies [number, number][])
    assert.throws(() => admitSpeedManoeuvre("horse", "arcs[0].radius", radius, 0.25, WALK, width), {
      name: "AutoMovieArchetypeRefusal",
      axis: "arcs[0].radius",
      value: radius,
      feasible: { kind: "range", minimum: 4, maximum: 8 - width, unit: "m" },
    });
});
