import type { IAutoMoviePolarSector } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { radial } from "./radial";

const E: number = Math.SQRT2 - 1;

describe("radial", () => {
  test("reads a constant radius jet on a four-quarter circle", () => {
    const read: (phi: number) => IAutoMoviePolarSector.Jet = radial({
      extents: [4, 4, 4, 4],
      shoulders: [E, E, E, E],
    });
    for (const phi of [0.2, 2, 4.4]) {
      const [r, dr, ddr] = read(phi);
      assert.ok(Math.abs(r - 4) < 1e-9);
      assert.ok(Math.abs(dr) < 1e-8);
      assert.ok(Math.abs(ddr) < 1e-7);
    }
  });

  test("reads the same circle from a chain declared with zero touch offsets", () => {
    const read: (phi: number) => IAutoMoviePolarSector.Jet = radial({
      extents: [4, 4, 4, 4],
      shoulders: [E, E, E, E],
      touch: [0, 0, 0, 0],
    });
    for (const phi of [0.2, 2, 4.4]) {
      const [r, dr] = read(phi);
      assert.ok(Math.abs(r - 4) < 1e-9);
      assert.ok(Math.abs(dr) < 1e-8);
    }
  });
});
