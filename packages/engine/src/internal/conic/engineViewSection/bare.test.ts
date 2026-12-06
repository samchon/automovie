import type { IAutoMovieQuarters, IAutoMovieViewSection } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { bare } from "./bare";

const E: number = Math.SQRT2 - 1;
const box: IAutoMovieViewSection.IBox = { extents: [3, 2, 3, 2] };
const shoulders: IAutoMovieQuarters<number> = [E, E, E, E];

test("prepares guides and observations with zero measures", (): void => {
  const section = bare(box, shoulders);
  assert.equal(section.girth, 0);
  assert.deepEqual(section.diagonals, [0, 0, 0, 0]);
  assert.deepEqual(section.fullness, [0, 0, 0, 0]);
  assert.equal(section.conics.failure, null);
  assert.ok(section.knots.length > 0);
  // The vertex guide is r'' = r - kappa r^2 with kappa = a / b^2.
  assert.ok(Math.abs(section.guides[0].curvature - (3 - (3 / 4) * 9)) < 1e-13);
  assert.ok(Math.abs(section.guides[1].curvature - (2 - (2 / 9) * 4)) < 1e-13);
  assert.equal(section.guides[2].angle, Math.PI);
});
