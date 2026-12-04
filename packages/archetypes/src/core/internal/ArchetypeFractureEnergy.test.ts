import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ArchetypeFractureEnergy } from "./ArchetypeFractureEnergy";

describe("Fragment energy admission", (): void => {
  test("accepts the momentum threshold and reports it when energy falls short", (): void => {
    const momentum: IAutoMovieVector3 = { x: 3, y: 4, z: 0 };
    // Kinetic energy is squared momentum divided by twice the mass.
    assert.deepEqual(ArchetypeFractureEnergy(6.25, 2, momentum), { sufficient: true });
    assert.deepEqual(ArchetypeFractureEnergy(6, 2, momentum), { sufficient: false, minimum: 6.25 });
  });

  test("admits rest and requires positive fragment mass", (): void => {
    const rest: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    assert.deepEqual(ArchetypeFractureEnergy(0, 2, rest), { sufficient: true });
    assert.throws(() => ArchetypeFractureEnergy(1, 0, rest));
  });
});
