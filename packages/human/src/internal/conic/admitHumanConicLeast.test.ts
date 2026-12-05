import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { admitHumanConicLeast } from "./admitHumanConicLeast";

describe("admitHumanConicLeast", () => {
  test("tags a bare number as one shoulder for every arc and a list as one per arc", () => {
    assert.deepEqual(admitHumanConicLeast(0.25), { type: "uniform", shoulder: 0.25 });
    assert.deepEqual(admitHumanConicLeast([0.1, 0.2]), { type: "perArc", shoulders: [0.1, 0.2] });
  });

  test("returns a tagged least itself and an absent one as undefined", () => {
    const tagged: IAutoMovieHumanConicSection.ILeast = { type: "perArc", shoulders: [0.3] };
    assert.equal(admitHumanConicLeast(tagged), tagged);
    assert.equal(admitHumanConicLeast(undefined), undefined);
  });
});
