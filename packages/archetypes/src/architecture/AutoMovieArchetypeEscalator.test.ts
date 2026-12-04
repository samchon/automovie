import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeEscalator as Escalator } from "../index";

const RISE: number = 7 - (5 * Math.sqrt(3)) / 2;
const LENGTH: number = 5.6 + 5 * Math.PI / 6;
const DIMENSIONS: Parameters<typeof Escalator.profile>[0]["dimensions"] = {
  rise: RISE,
  incline: 30,
  lowerRadius: 2,
  upperRadius: 3,
  level: 2,
  speed: 0.5,
  handrail: 1,
  width: 1,
};

describe("Escalator tread path", (): void => {
  test("supplies the rise left over from unequal transition circles", (): void => {
    const profile = Escalator.profile({ dimensions: DIMENSIONS });
    assert.ok(Math.abs(profile.straight - 4) <= 128 * Number.EPSILON);
    assert.ok(Math.abs(profile.length - LENGTH) <= 128 * Number.EPSILON);
    assert.throws(() => Escalator.profile({ dimensions: { ...DIMENSIONS, rise: 0.5 } }));
  });

  test("places the tread through combs, transition joins, incline and return", (): void => {
    const profile = Escalator.profile({ dimensions: DIMENSIONS });
    const lowerJoin: number = 0.8 + Math.PI / 3;
    const upperComb: number = 4.1 + 2 * Math.sqrt(3);
    for (const [distance, y, z] of [
      [-0.25, -0.25, 0],
      [0.4, 0, 0.4],
      [lowerJoin, 2 - Math.sqrt(3), 1.8],
      [lowerJoin + 2, 3 - Math.sqrt(3), 1.8 + Math.sqrt(3)],
      [LENGTH - 0.8, RISE, upperComb - 0.8],
      [LENGTH - 0.4, RISE, upperComb - 0.4],
      [LENGTH + 0.25, RISE - 0.25, upperComb],
    ] as const) {
      const at = Escalator.station(profile, distance);
      assert.ok(Math.hypot(at.x, at.y - y, at.z - z) <= 128 * Number.EPSILON, `Station ${distance}`);
    }
  });
});
