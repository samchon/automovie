import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { profileEscalatorArchetype } from "./profileEscalatorArchetype";

// The transition trigonometry and accumulated distances, in metres.
const ROUNDING: number = 128 * Number.EPSILON;
// A 30 degree turn on 2 m and 3 m radii rises 5 - 5 sqrt(3) / 2 m, so this rise leaves 2 m for the incline.
const DIMENSIONS = {
  rise: 7 - (5 * Math.sqrt(3)) / 2,
  incline: 30,
  lowerRadius: 2,
  upperRadius: 3,
  level: 2,
  speed: 0.5,
  handrail: 1,
  width: 1,
};

test("supplies the rise the transitions miss with a 4 m inclined straight", (): void => {
  const band = profileEscalatorArchetype({ dimensions: DIMENSIONS });
  assert.ok(Math.abs(band.straight - 4) <= ROUNDING, `${band.straight}`);
  // Two 0.8 m combs, the two arcs' 5 pi / 6 m and the straight.
  assert.ok(Math.abs(band.length - (1.6 + (5 * Math.PI) / 6 + 4)) <= ROUNDING, `${band.length}`);
});

test("refuses a rise too small for both transitions", (): void => {
  assert.throws(() => profileEscalatorArchetype({ dimensions: { ...DIMENSIONS, rise: 0.5 } }), Error);
});
