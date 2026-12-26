import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import { readMissingGeometryRefusal } from "../test/engine/geometry/readMissingGeometryRefusal";

import { sectionConstructionComposedEnd } from "./sectionConstructionComposedEnd";
import type {
  IAutoMovieConstructionSkinCut,
} from "../../geometry/construction/IAutoMovieConstructionSkinCut";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";

describe("sectionConstructionComposedEnd", () => {
  // The unit cylinder (cos v, sin v, u).
  const cylinder: IAutoMovieSolidSurface = {
    name: "child",
    orientation: 1,
    jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({
      success: true,
      value: {
        p: [AutoMovieGeometryMath.cos(v), AutoMovieGeometryMath.sin(v), u],
        u: [0, 0, 1],
        v: [-AutoMovieGeometryMath.sin(v), AutoMovieGeometryMath.cos(v), 0],
        uu: [0, 0, 0],
        uv: [0, 0, 0],
        vv: [-AutoMovieGeometryMath.cos(v), -AutoMovieGeometryMath.sin(v), 0],
      },
    }),
  };
  // A cut standing at 10 + 2 sin ψ with its two derivatives.
  const cut: IAutoMovieConstructionSkinCut.ICut = {
    reach: { minimum: 8, maximum: 12 },
    at: (psi: number) => ({
      success: true,
      value: { station: 10 + 2 * AutoMovieGeometryMath.sin(psi), first: 2 * AutoMovieGeometryMath.cos(psi), second: -2 * AutoMovieGeometryMath.sin(psi) },
    }),
  };
  const near = (actual: readonly number[], expected: readonly number[]): void =>
    actual.forEach((v, i) => assert.ok(Math.abs(v - expected[i]!) < 1e-12, `${i}: ${v} vs ${expected[i]}`));

  test("points the axis along the stations into the kept side", () => {
    const up = sectionConstructionComposedEnd("arm", cylinder, cut, 1, 8);
    assert.ok(up.success);
    near(up.value.axis, [0, 0, 1]);
    assert.equal(up.value.name, "arm");
    const down = sectionConstructionComposedEnd("arm", cylinder, cut, -1, 8);
    assert.ok(down.success);
    near(down.value.axis, [0, 0, -1]);
  });

  test("reads the cut's section point with its phase derivatives", () => {
    const made = sectionConstructionComposedEnd("arm", cylinder, cut, 1, 8);
    assert.ok(made.success);
    const psi: number = 0.7;
    const at = requireGeometryValue(made.value.at(psi));
    near(at.point, [AutoMovieGeometryMath.cos(psi), AutoMovieGeometryMath.sin(psi), 10 + 2 * AutoMovieGeometryMath.sin(psi)]);
    near(at.first, [-AutoMovieGeometryMath.sin(psi), AutoMovieGeometryMath.cos(psi), 2 * AutoMovieGeometryMath.cos(psi)]);
    assert.ok(at.second !== undefined);
    near(at.second, [-AutoMovieGeometryMath.cos(psi), -AutoMovieGeometryMath.sin(psi), -2 * AutoMovieGeometryMath.sin(psi)]);
  });

  test("does not read the skin again where the cut has read it", () => {
    const made = sectionConstructionComposedEnd(
      "arm",
      { ...cylinder, jet: () => assert.fail("read again") },
      {
        ...cut,
        at: (psi: number) => {
          const value = requireGeometryValue(cut.at(psi));
          return { success: true, value: { ...value, skin: requireGeometryValue(cylinder.jet(value.station, psi)) } };
        },
      },
      1, 8,
    );
    assert.ok(made.success);
    near(requireGeometryValue(made.value.at(0.7)).point, [AutoMovieGeometryMath.cos(0.7), AutoMovieGeometryMath.sin(0.7), 10 + 2 * AutoMovieGeometryMath.sin(0.7)]);
  });

  test("refuses stations without a mean direction", () => {
    const flat: IAutoMovieSolidSurface = {
      ...cylinder,
      jet: (u: number, v: number) => ({
        success: true,
        value: { ...requireGeometryValue(cylinder.jet(u, v)), u: [0, 0, 0] },
      }),
    };
    assert.equal(
      readMissingGeometryRefusal(sectionConstructionComposedEnd("arm", flat, cut, 1, 8)),
      "the stations of arm have no mean direction across its section",
    );
  });
});
