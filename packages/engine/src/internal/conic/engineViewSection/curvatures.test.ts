import type { IAutoMovieQuarters, IAutoMovieViewSection } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { curvatures } from "./curvatures";

const E: number = Math.SQRT2 - 1;
const box: IAutoMovieViewSection.IBox = { extents: [3, 2, 3, 2] };
const shoulders: IAutoMovieQuarters<number> = [E, E, E, E];

test("reads the ellipse vertex curvatures a / b^2", (): void => {
  const value = curvatures(box, shoulders);
  [3 / 4, 2 / 9, 3 / 4, 2 / 9].forEach((expected: number, q: number) => assert.ok(Math.abs(value[q] - expected) < 1e-14, `${q}`));
});
