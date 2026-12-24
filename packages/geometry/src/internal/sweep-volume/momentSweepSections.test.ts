import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSweep, IAutoMovieSweepSurface } from "@automovie/interface";

import { momentSweepSections } from "./momentSweepSections";

function polar(
  profile: (u: number, v: number) => number,
): IAutoMovieSweepSurface {
  const surface: Pick<IAutoMovieSweepSurface, "sweep" | "profile"> = { sweep: {} as IAutoMovieSweep, profile };
  return surface as IAutoMovieSweepSurface;
}

describe("momentSweepSections", () => {
  test("writes each step's area and first moments at its centre", () => {
    // A circle of radius 1 + u has area pi (1 + u)^2 and no first moment.
    const out: Float64Array = momentSweepSections(
      polar((u: number): number => 1 + u),
      400,
      256,
    );
    assert.equal(out.length, 1200);
    for (const i of [0, 199, 399]) {
      const u: number = (i + 0.5) / 400;
      assert.ok(
        Math.abs(out[3 * i]! - Math.PI * (1 + u) ** 2) <= 1e-12,
        `area ${i}`,
      );
      assert.ok(Math.abs(out[3 * i + 1]!) <= 1e-12, `mx ${i}`);
      assert.ok(Math.abs(out[3 * i + 2]!) <= 1e-12, `my ${i}`);
    }
  });

  test("integrates a polar section's area and first moment exactly", () => {
    // r = 1 + cos(theta) / 2: area = (1/2) integral r^2 = pi (1 + 1/8), and
    // integral of x dA = (1/3) integral r^3 cos = pi (1/2 + 1/32); the
    // midpoint sum over 256 directions is exact for this low-degree series.
    const out: Float64Array = momentSweepSections(
      polar((_: number, v: number): number => 1 + Math.cos(2 * Math.PI * v) / 2),
      1,
      256,
    );
    assert.ok(Math.abs(out[0]! - Math.PI * 1.125) <= 1e-12, `${out[0]}`);
    assert.ok(Math.abs(out[1]! - Math.PI * 0.53125) <= 1e-12, `${out[1]}`);
    assert.ok(Math.abs(out[2]!) <= 1e-12, `${out[2]}`);
  });

  test("reads a compiled surface's prepared row in place of its profile", () => {
    const surface: Pick<IAutoMovieSweepSurface, "sweep" | "profile"> & {
      prepareRow: (u: number) => { profile: (v: number) => number };
    } = {
      sweep: {} as IAutoMovieSweep,
      profile: (): number => {
        throw new Error("profile read");
      },
      prepareRow: (): { profile: (v: number) => number } => ({
        profile: (): number => 2,
      }),
    };
    const out: Float64Array = momentSweepSections(
      surface as unknown as IAutoMovieSweepSurface,
      1,
      8,
    );
    assert.ok(Math.abs(out[0]! - 4 * Math.PI) <= 1e-12, `${out[0]}`);
  });

  test("takes the polygon through the points of a sweep by parameter, less its holes", () => {
    // A square of 4 m² about (3, 0) and in it one of 1 m² about (2.5, 0), which goes round the other way.
    const outer = [[2, -1], [4, -1], [4, 1], [2, 1]] as const;
    const hole = [[2, -0.5], [2, 0.5], [3, 0.5], [3, -0.5]] as const;
    const surface: Pick<IAutoMovieSweepSurface, "sweep" | "loops" | "shape"> = {
      sweep: { correspondence: "parameter" } as IAutoMovieSweep,
      loops: 2,
      shape: (_: number, v: number, loop: number = 0) => {
        const [x, y] = (loop === 0 ? outer : hole)[4 * v]!;
        return { x, y };
      },
    };
    assert.deepEqual([...momentSweepSections(surface as IAutoMovieSweepSurface, 1, 4)], [3, 4 * 3 - 2.5, 0]);
  });
});
