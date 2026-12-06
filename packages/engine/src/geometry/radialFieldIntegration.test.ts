import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { IAutoMovieIntegrateRadialField } from "@automovie/interface";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("radial field integration integrates prescribed depths and preserves normalized units through admission", (): void => {
  const integrate = AutoMovieEngineGeometry.integrateRadialField;
  const site: IAutoMovieIntegrateRadialField.ISite = { x: 0.5, y: 0.5, z: 0 };
  const square: IAutoMovieIntegrateRadialField.IProps = {
    polygon: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    sites: [site],
    radius: 1,
    power: 2,
  };
  const squared = integrate(square);
  const cubed = integrate({ ...square, power: 3 });
  assert(
    Math.abs(squared.integral - 127 / 180) <= 1e-12 &&
      Math.abs(cubed.integral - 509 / 840) <= 1e-12 &&
      [squared, cubed].every(
        ({ area, gradient }) =>
          area === 1 &&
          gradient.every((component) => Math.abs(component) <= 1e-12),
      ),
    "independent polynomial moments",
  );
  assert.deepStrictEqual(
    integrate({
      ...square,
      polygon: [...square.polygon].reverse(),
      sites: [site, { ...site }, { ...site, z: 1e200 }],
    }),
    squared,
    "clockwise footprint and inactive or duplicate sites",
  );
  assert.deepStrictEqual(
    integrate({ ...square, sites: [] }),
    {
      integral: 0,
      gradient: [0, 0],
      area: 1,
    },
    "empty field over finite area",
  );

  for (const r of [1, 1e-90, 1e100]) {
    const half = integrate({
      polygon: [
        [0, -2 * r],
        [2 * r, -2 * r],
        [2 * r, 2 * r],
        [0, 2 * r],
      ],
      sites: [{ x: 0, y: 0, z: 0 }],
      radius: r,
      power: 2,
    });
    assert(
      Math.abs(half.integral / (r * r) - Math.PI / 6) <= 1e-12 &&
        Math.abs(half.gradient[0] / r + 16 / 15) <= 1e-12 &&
        Math.abs(half.gradient[1] / r) <= 1e-12 &&
        Math.abs(half.area / (r * r) - 8) <= 1e-12,
      "scale-invariant radius-normalized half disk",
    );
  }

  const invalid: [string, IAutoMovieIntegrateRadialField.IProps, string][] = [
    ["zero radius", { ...square, radius: 0 }, "positive radius"],
    [
      "squared radius underflow",
      { ...square, radius: Number.MIN_VALUE },
      "squared-coordinate range",
    ],
    [
      "squared radius overflow",
      { ...square, radius: 1e200 },
      "squared-coordinate range",
    ],
    [
      "site clipping overflow",
      {
        ...square,
        polygon: [
          [-1e300, -1],
          [1e300, -1],
          [1e300, 1],
          [-1e300, 1],
        ],
        sites: [
          { x: -1e120, y: 0, z: 0 },
          { x: 1e120, y: 0, z: 0 },
        ],
      },
      "site clipping exceeds finite arithmetic",
    ],
  ];
  assert.deepStrictEqual(
    invalid
      .filter(
        ([, input, message]) => !throwsError(() => integrate(input), message),
      )
      .map(([name]) => name),
    [],
    "invalid field domain and arithmetic",
  );
});
