import { nclose, throwsError } from "@automovie/config";
import type {
  IAutoMovieHumanNeckPrior,
  IAutoMovieHumanNeckSource,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanNeckSourcePoint } from "../../neck/neck-source/humanNeckSourcePoint";
import { buildHumanNeckSource } from "./buildHumanNeckSource";

/** Pure unit-circle harmonic prior (`x = cos(t)`, `z = sin(t)`, flat `y = 0`). */
const CIRCULAR_PRIOR: IAutoMovieHumanNeckPrior.IPrior = {
  order: 256,
  samples: 64,
  width: {
    level: [0, 0, 0],
    sex: [0, 0, 0],
    gain: [1, 1, 1],
  },
  depth: {
    level: [0, 0, 0],
    sex: [0, 0, 0],
    gain: [1, 1, 1],
  },
  place: {
    level: [-10, -12, -14],
    sex: [0, 0, 0],
  },
  drop: [-20, -10, 0],
  rings: [
    { x: [0, 1], z: [1], y: [0] },
    { x: [0, 1], z: [1], y: [0] },
    { x: [0, 1], z: [1], y: [0] },
  ],
};

describe("buildHumanNeckSource", () => {
  test("closes circular perimeter to target neck and neckBase girths, registers C7 exactly, and computes posterior secant", () => {
    const scale: number = 1.5;
    const neckGirth: number = 320;
    const baseGirth: number = 380;
    const cervicaleX: number = -25;
    const cervicaleY: number = 1400;

    const out: IAutoMovieHumanNeckSource.IOutput = buildHumanNeckSource(
      {
        neck: neckGirth,
        neckBase: {
          girth: baseGirth,
          cervicaleHeight: cervicaleY,
          cervicaleOrigin: cervicaleX,
          sideNeckPointHeight: cervicaleY - 5,
          suprasternaleHeight: cervicaleY - 35,
        },
        sex: 0,
      },
      scale,
      CIRCULAR_PRIOR,
    );

    // Inscribed 256-gon perimeter on unit circle = 256 * 2 * sin(pi / 256).
    const polygonPerimeter: number = 256 * 2 * Math.sin(Math.PI / 256);
    assert.ok(
      nclose(out.rows[0]!.width, (scale * baseGirth) / polygonPerimeter, 1e-10),
    );
    assert.ok(
      nclose(out.rows[2]!.width, (scale * neckGirth) / polygonPerimeter, 1e-10),
    );
    // Exact rigid C7 registration in X and height in Y.
    assert.ok(
      nclose(out.registration.mappedCervicaleX, cervicaleX * scale, 1e-10),
    );
    assert.ok(nclose(out.head.back, cervicaleX * scale, 1e-10));
    assert.ok(nclose(out.head.backLevel, cervicaleY * scale, 1e-10));

    // Bilateral symmetry of evaluated points: z(-phase) = -z(phase), x(-phase) = x(phase).
    const pos: [number, number, number] = humanNeckSourcePoint(out.rows[1]!, 0.7);
    const neg: [number, number, number] = humanNeckSourcePoint(out.rows[1]!, -0.7);
    assert.ok(nclose(pos[0], neg[0], 1e-12));
    assert.ok(nclose(pos[1], neg[1], 1e-12));
    assert.ok(nclose(pos[2], -neg[2], 1e-12));
  });

  test("refuses non-positive tapes, non-positive scale, or degenerate vertical drop", () => {
    const validInput = {
      neck: 330,
      neckBase: {
        girth: 380,
        cervicaleHeight: 1400,
        cervicaleOrigin: -20,
        sideNeckPointHeight: 1395,
        suprasternaleHeight: 1365,
      },
      sex: 0,
    };
    assert.ok(
      throwsError(
        () => buildHumanNeckSource(validInput, 0, CIRCULAR_PRIOR),
        "positive tapes and a positive calibration scale",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanNeckSource(
            { ...validInput, neck: -10 },
            1,
            CIRCULAR_PRIOR,
          ),
        "positive tapes",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanNeckSource(validInput, 1, {
            ...CIRCULAR_PRIOR,
            drop: [-10, 0, 0],
          }),
        "no height secant",
      ),
    );
  });
});
