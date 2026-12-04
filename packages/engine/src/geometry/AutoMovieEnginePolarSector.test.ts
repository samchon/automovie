import { AutoMovieEnginePolarSector } from "@automovie/engine";
import type { IAutoMoviePolarSector } from "@automovie/interface";

import { throwsError } from "../../../../test/src/features/internal/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("AutoMovieEnginePolarSector preserves guide values and handles fractional and collapsed angular sectors", (): void => {
  const angles: number[] = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
  const guides: IAutoMoviePolarSector.IGuide[] = angles.map(
    (angle: number, i: number) => ({
      angle,
      value: [2, 1, 1.5, 1][i]!,
      slope: [0.3, -0.2, 0, 0.1][i]!,
      curvature: [-1, 0.5, 0, 2][i]!,
    }),
  );
  const fullness: number[] = [0.1, 0, -0.2, 0.05];
  function jet(phi: number): IAutoMoviePolarSector.Jet {
    return AutoMovieEnginePolarSector.radius(guides, fullness, phi);
  }
  function near(
    a: readonly number[],
    b: readonly number[],
    e: number,
  ): boolean {
    return a.every((x: number, i: number): boolean => Math.abs(x - b[i]!) <= e);
  }

  // and 2.
  guides.forEach((g: IAutoMoviePolarSector.IGuide, i: number): void => {
    const own: number[] = [g.value, g.slope, g.curvature];
    assert(
      near(jet(g.angle), own, 1e-12) &&
        near(jet(g.angle + 2 * Math.PI), own, 1e-12),
      `guide ${i}`,
    );
    assert(near(jet(g.angle - 1e-9), own, 1e-6), `below ${i}`);
  });

  const h: number = 1e-5;
  for (const phi of [0.4, 2.1, 3.9, 5.5]) {
    const [, d1, d2] = jet(phi);
    assert(
      Math.abs((jet(phi + h)[0] - jet(phi - h)[0]) / (2 * h) - d1) <= 1e-6 &&
        Math.abs((jet(phi + h)[1] - jet(phi - h)[1]) / (2 * h) - d2) <= 1e-6,
      `derivatives ${phi}`,
    );
  }

  const middle: number = Math.PI / 4;
  const bare: number = AutoMovieEnginePolarSector.radius(
    guides,
    [0, 0, -0.2, 0.05],
    middle,
  )[0];
  assert(Math.abs(jet(middle)[0] - bare - 0.1) <= 1e-12, "fullness");
  const f: number = AutoMovieEnginePolarSector.fullnessAt(
    guides[0]!,
    guides[1]!,
    Math.PI / 2,
    1.9,
  );
  assert(
    Math.abs(
      AutoMovieEnginePolarSector.radius(guides, [f, 0, -0.2, 0.05], middle)[0] -
        1.9,
    ) <= 1e-12,
    "fullness at",
  );

  const round: IAutoMoviePolarSector.IGuide[] = angles.map((angle: number) => ({
    angle,
    value: 1,
    slope: 0,
    curvature: 0,
  }));
  assert(
    [0.3, 1.9, 4.4].every((phi: number): boolean =>
      near(
        AutoMovieEnginePolarSector.radius(round, [0, 0, 0, 0], phi),
        [1, 0, 0],
        1e-12,
      ),
    ),
    "circle",
  );

  const midpointRoundoff: number = 16 * Number.EPSILON;
  assert(
    Math.abs(
      AutoMovieEnginePolarSector.radius(
        round,
        [0, 0, 0, 0.5],
        -Math.PI / 4,
      )[0] - 1.5,
    ) <= midpointRoundoff,
    "negative angle selects the midpoint of the closing sector",
  );

  assert(
    AutoMovieEnginePolarSector.point([2, 0, 0], Math.PI / 2).every(
      (v: number[], k: number): boolean =>
        near(
          v,
          [
            [0, 2],
            [-2, 0],
            [0, -2],
          ][k]!,
          1e-12,
        ),
    ),
    "point",
  );

  assert.deepStrictEqual(
    AutoMovieEnginePolarSector.point([2, 0, 0], 0)[2][0],
    -2,
    "radius-two circle accelerates toward the center at zero",
  );

  assert(
    throwsError(
      (): unknown =>
        AutoMovieEnginePolarSector.radius(guides.slice(0, 1), [0], 0),
      "needs two guides",
    ),
    "one guide",
  );
  assert(
    throwsError(
      (): unknown =>
        AutoMovieEnginePolarSector.radius(
          [guides[0]!, { ...guides[1]!, angle: guides[0]!.angle }],
          [0, 0],
          1,
        ),
      "must increase within one turn",
    ),
    "no increasing angle",
  );
});
