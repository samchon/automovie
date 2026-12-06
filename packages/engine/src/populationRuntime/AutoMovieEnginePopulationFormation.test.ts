import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEnginePopulationFormation } from "../index";

test("prepareRotateFormationLocalOffset turns a unit-local offset by a positive-Y heading in degrees", (): void => {
  const offset: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
  const cases: [number, IAutoMovieVector3][] = [
    [0, { x: 1, y: 2, z: 3 }],
    [90, { x: 3, y: 2, z: -1 }],
    [180, { x: -1, y: 2, z: -3 }],
  ];
  assert.equal(
    cases.every(([heading, expected]: [number, IAutoMovieVector3]): boolean =>
      vclose(
        AutoMovieEnginePopulationFormation.prepareRotateFormationLocalOffset(
          heading,
        )(offset),
        expected,
        1e-12,
      ),
    ),
    true,
    "the heading turns offsets about +Y",
  );
});
