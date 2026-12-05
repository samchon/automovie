import type { AutoMovieHumanSex, IAutoMovieHumanBackProfile, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanBackProfileOf } from "./humanBackProfileOf";

const TOLERANCE: number = 1e-9;

describe("humanBackProfileOf", () => {
  test("spans cervicale to PSIS by the survey's trunk length scaled to the person's stature", () => {
    // Ohlendorf et al. 2023: 488.76 mm at 1800 mm for men, 453.51 mm at 1670 mm for women.
    for (const [sex, stature, chord] of [
      ["male", 1800, 488.76],
      ["male", 1620, 488.76 * 0.9],
      ["female", 1670, 453.51],
    ] as const) {
      const profile: IAutoMovieHumanBackProfile.IProfile = humanBackProfileOf(measures(sex, stature, 50, 40));
      const psis: IAutoMovieHumanBackProfile.IKnot = profile.knots.at(-1)!;
      assert.ok(Math.abs(Math.hypot(psis.x, 1500 - psis.y) - chord) <= TOLERANCE * chord);
    }
  });

  test("names the five knots down the line, the apices level and the inflection straight", () => {
    const profile: IAutoMovieHumanBackProfile.IProfile = humanBackProfileOf(measures("male", 1800, 50, 40));
    const [cervicale, kyphosis, inflection, lordosis, psis] = profile.knots;
    assert.deepEqual(
      profile.knots.map((knot: IAutoMovieHumanBackProfile.IKnot): string => knot.name),
      ["cervicale", "kyphosisApex", "inflection", "lordosisApex", "psis"],
    );
    assert.deepEqual([cervicale!.x, cervicale!.y], [0, 1500]);
    assert.ok(
      profile.knots.every(
        (knot: IAutoMovieHumanBackProfile.IKnot, k: number): boolean => k === 0 || knot.y < profile.knots[k - 1]!.y,
      ),
    );
    // The kyphosis bows backward and the lordosis forward of the inflection.
    assert.ok(kyphosis!.x < inflection!.x && lordosis!.x > inflection!.x);
    assert.deepEqual([kyphosis!.slope, inflection!.curvature, lordosis!.slope], [0, 0, 0]);
    const [r1, r2] = profile.radii;
    assert.deepEqual([kyphosis!.curvature, lordosis!.curvature], [1 / r1, -1 / r2]);
    // The thoracic arc turns through the kyphosis and the lumbar one through the lordosis; their lengths
    // stand in Gray's 18 cm over 28 cm.
    assert.ok(Math.abs((r2 * 40) / (r1 * 50) - 180 / 280) <= TOLERANCE);
    // The line leaves PSIS leaning back again.
    assert.ok(psis!.slope > 0 && psis!.x < lordosis!.x);
  });

  test("passes the line through every knot with the knot's place and slope", () => {
    const profile: IAutoMovieHumanBackProfile.IProfile = humanBackProfileOf(measures("female", 1650, 56, 49));
    for (const knot of profile.knots) {
      const [x, slope] = profile.at(knot.y);
      assert.ok(Math.abs(x - knot.x) <= TOLERANCE, knot.name);
      assert.ok(Math.abs(slope - knot.slope) <= TOLERANCE, knot.name);
    }
    for (const knot of [profile.knots[1]!, profile.knots[3]!])
      assert.ok(Math.abs(profile.at(knot.y)[2] - knot.curvature) <= TOLERANCE, knot.name);
  });

  test("reads each arc as a circle of its radius between the knots", () => {
    const profile: IAutoMovieHumanBackProfile.IProfile = humanBackProfileOf(measures("male", 1750, 52, 33));
    const [r1, r2] = profile.radii;
    const [cervicale, kyphosis, inflection, lordosis, psis] = profile.knots;
    // The thoracic arc's centre lies r1 ahead of its apex, the lumbar arc's r2 behind its apex; x(y) on a
    // circle has x'' = ±(1 + x'^2)^(3/2) / r.
    const centre1: [number, number] = [kyphosis!.x + r1, kyphosis!.y];
    const centre2: [number, number] = [lordosis!.x - r2, lordosis!.y];
    for (let y: number = cervicale!.y - 1; y > inflection!.y; y -= 17) {
      const [x, slope, curvature] = profile.at(y);
      assert.ok(Math.abs(Math.hypot(x - centre1[0], y - centre1[1]) - r1) <= 1e-6);
      assert.ok(Math.abs(curvature * r1 - (1 + slope * slope) ** 1.5) <= TOLERANCE);
    }
    for (let y: number = inflection!.y - 1; y > psis!.y; y -= 13) {
      const [x, slope, curvature] = profile.at(y);
      assert.ok(Math.abs(Math.hypot(x - centre2[0], y - centre2[1]) - r2) <= 1e-6);
      assert.ok(Math.abs(curvature * r2 + (1 + slope * slope) ** 1.5) <= TOLERANCE);
    }
  });

  test("continues straight along the end tangents above cervicale and below PSIS", () => {
    const profile: IAutoMovieHumanBackProfile.IProfile = humanBackProfileOf(measures("male", 1800, 50, 40));
    const cervicale: IAutoMovieHumanBackProfile.IKnot = profile.knots[0]!;
    const psis: IAutoMovieHumanBackProfile.IKnot = profile.knots[4]!;
    assert.deepEqual(profile.at(1600), [cervicale.slope * 100, cervicale.slope, 0]);
    const [x, slope, curvature] = profile.at(psis.y - 50);
    assert.ok(Math.abs(x - (psis.x - 50 * psis.slope)) <= TOLERANCE);
    assert.deepEqual([slope, curvature], [psis.slope, 0]);
  });
});

function measures(
  sex: AutoMovieHumanSex,
  stature: number,
  kyphoticAngle: number,
  lordoticAngle: number,
): IAutoMovieHumanBodyMeasures {
  return { sex, stature, cervicaleHeight: 1500, kyphoticAngle, lordoticAngle } as IAutoMovieHumanBodyMeasures;
}
