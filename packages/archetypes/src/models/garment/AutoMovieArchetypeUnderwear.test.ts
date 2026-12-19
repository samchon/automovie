import assert from "node:assert/strict";
import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentWearer,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeUnderwear } from "./AutoMovieArchetypeUnderwear";

const FABRIC: IAutoMovieGarmentFabric = {
  id: "knit",
  density: 0.2,
  thickness: 0.001,
  warp: 600,
  weft: 400,
  shear: 50,
  bending: 0.0001,
  damping: 0,
};

/** A neutral cylindrical trunk with the limb landmarks underwear reads. */
function wearer(): IAutoMovieGarmentWearer {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= 120; ++row)
    for (let column = 0; column < 32; ++column) {
      const angle: number = (Math.PI * column) / 16;
      positions.push(
        0.135 * Math.cos(angle),
        (40 + row) / 100,
        0.135 * Math.sin(angle),
      );
      if (row === 120) continue;
      const a: number = row * 32 + column;
      const b: number = row * 32 + ((column + 1) % 32);
      indices.push(a, b, a + 32, b, b + 32, a + 32);
    }
  return {
    positions: Float64Array.from(positions),
    indices: Uint32Array.from(indices),
    joints: {
      leftUpperLeg: { x: 0.09, y: 0.9, z: 0 },
      rightUpperLeg: { x: -0.09, y: 0.9, z: 0 },
      leftLowerLeg: { x: 0.09, y: 0.45, z: 0 },
      rightLowerLeg: { x: -0.09, y: 0.45, z: 0 },
      leftUpperArm: { x: 0.18, y: 1.45, z: 0 },
      rightUpperArm: { x: -0.18, y: 1.45, z: 0 },
    },
  };
}

const PARAMS: AutoMovieArchetypeUnderwear.IParams = {
  measures: {
    waist: 0.76,
    hips: 0.96,
    seat: 1.0,
    upperLeg: 0.55,
    chest: 1.0,
    neck: 0.38,
    shoulderToShoulder: 0.42,
    hpsToBust: 0.28,
    hpsToWaistBack: 0.42,
    waistToArmpit: 0.2,
    waistToHips: 0.2,
    waistToSeat: 0.25,
    waistToUpperLeg: 0.3,
    crossSeam: 0.7,
    crossSeamFront: 0.35,
  },
  support: {
    at: { x: 0, y: 1, z: 0 },
    fabric: FABRIC,
    clearance: 0.002,
    stretch: 0.5,
  },
  segments: 8,
  allowance: 0.006,
  spacing: 0.06,
};

const BOTH: IAutoMovieHumanUnderwear = {
  top: "bra",
  bottom: "boxerBriefs",
  color: "#124155",
};

describe("AutoMovieArchetypeUnderwear", (): void => {
  test("omits a garment chosen as none, leaving no layer to cover its region", (): void => {
    const skin: IAutoMovieGarmentWearer = wearer();
    const bare = AutoMovieArchetypeUnderwear.preparePose(
      skin,
      PARAMS,
      { top: "none", bottom: "none", color: "#124155" },
    );
    assert.ok(bare.success, JSON.stringify(bare));
    assert.equal(bare.value.layers.length, 0);
  });

  test("refuses negative stretch and clearance below half the fabric thickness", (): void => {
    const skin: IAutoMovieGarmentWearer = wearer();
    for (const [change, field] of [
      [{ stretch: -0.1 }, "stretch"],
      [{ clearance: 0 }, "clearance"],
    ] satisfies [Partial<AutoMovieArchetypeUnderwear.IParams["support"]>, string][]) {
      const fit = AutoMovieArchetypeUnderwear.preparePose(
        skin,
        { ...PARAMS, support: { ...PARAMS.support, ...change } },
        BOTH,
      );
      assert.ok(!fit.success, field);
      assert.ok(
        fit.errors.some((error) => error.axis === field),
        `${field}: ${JSON.stringify(fit.errors)}`,
      );
    }
  });

  test("refuses an invalid underwear colour by its layer path", (): void => {
    const skin: IAutoMovieGarmentWearer = wearer();
    const fit = AutoMovieArchetypeUnderwear.preparePose(skin, PARAMS, {
      ...BOTH,
      color: "not-a-colour",
    });
    assert.ok(!fit.success);
    assert.ok(
      fit.errors.some((error) => error.axis === "layers[0].color"),
      JSON.stringify(fit.errors),
    );
  });

  test("refuses impossible measures with their public fields", (): void => {
    const skin: IAutoMovieGarmentWearer = wearer();
    const bad = AutoMovieArchetypeUnderwear.preparePose(
      skin,
      {
        ...PARAMS,
        measures: {
          ...PARAMS.measures,
          chest: -0.5,
          hpsToBust: Number.NaN,
        },
      },
      BOTH,
    );
    assert.ok(!bad.success);
    const paths = bad.errors.map((error) => error.path);
    assert.ok(paths.some((path) => path.includes("chest")), paths.join(", "));
    assert.ok(paths.some((path) => path.includes("hpsToBust")), paths.join(", "));
  });
});
