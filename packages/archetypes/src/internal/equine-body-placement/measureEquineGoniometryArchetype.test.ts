import type { AutoMovieArchetypeEquineGoniometry } from "../../animals/AutoMovieArchetypeEquineGoniometry";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureEquineGoniometryArchetype } from "./measureEquineGoniometryArchetype";

const GONIOMETRY: AutoMovieArchetypeEquineGoniometry.IInput["studyDoi"] = "10.3415/VCOT-15-11-0182";

function input(
  markers: AutoMovieArchetypeEquineGoniometry.IInput["markers"],
  planeNormal: AutoMovieArchetypeEquineGoniometry.IInput["planeNormal"] = { x: 1, y: 0, z: 0 },
): AutoMovieArchetypeEquineGoniometry.IInput {
  return { bone: "leftForeCannon", studyDoi: GONIOMETRY, markers, planeNormal };
}

describe("measureEquineGoniometryArchetype", (): void => {
  test("measures the oriented angle from the first ray to the second about the normal", (): void => {
    const result: AutoMovieArchetypeEquineGoniometry.IResult = measureEquineGoniometryArchetype(
      input([{ x: 0, y: 2, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 3 }]),
    );
    assert.ok(nclose(result.includedAngle, 90, 1e-12));
    assert.ok(vclose(result.projectedRays[0], { x: 0, y: 1, z: 0 }, 1e-15));
    assert.ok(vclose(result.projectedRays[1], { x: 0, y: 0, z: 1 }, 1e-15));
    assert.equal(result.limits, null);
    assert.equal(result.comparison?.position, "between-endpoint-means");
  });

  test("reads the reflex side when the normal flips", (): void => {
    const result: AutoMovieArchetypeEquineGoniometry.IResult = measureEquineGoniometryArchetype(
      input([{ x: 0, y: 2, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 3 }], { x: -4, y: 0, z: 0 }),
    );
    assert.ok(nclose(result.includedAngle, 270, 1e-12));
    assert.ok(vclose(result.normal, { x: -1, y: 0, z: 0 }, 0));
  });

  test("projects markers out of the plane and maps a zero turn to zero", (): void => {
    const straight: AutoMovieArchetypeEquineGoniometry.IResult = measureEquineGoniometryArchetype(
      input([{ x: 5, y: 1, z: 1 }, { x: 0, y: 0, z: 0 }, { x: -2, y: 3, z: 3 }]),
    );
    assert.ok(nclose(straight.includedAngle, 0, 1e-9));
    const opposite: AutoMovieArchetypeEquineGoniometry.IResult = measureEquineGoniometryArchetype(
      input([{ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: -1, z: 0 }]),
    );
    assert.ok(nclose(opposite.includedAngle, 180, 1e-12));
  });

  test("refuses a zero normal, a ray along the normal and an overflowing difference", (): void => {
    assert.throws(() => measureEquineGoniometryArchetype(input([{ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }], { x: 0, y: 0, z: 0 })), RangeError);
    assert.throws(() => measureEquineGoniometryArchetype(input([{ x: 2, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }])), RangeError);
    assert.throws(() => measureEquineGoniometryArchetype(input([{ x: 0, y: 1e308, z: 0 }, { x: 0, y: -1e308, z: 0 }, { x: 0, y: 0, z: 1 }])), RangeError);
  });
});
