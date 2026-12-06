import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { physicalShapeGjkWitness } from "./physicalShapeGjkWitness";

describe("physicalShapeGjkWitness", () => {
  it("keeps the witness on the second solid when a support read re-enters the query", () => {
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const second: IAutoMovieVector3 = { x: 3, y: 4, z: 0 };
    let nestedDistance: number | undefined;
    const located = physicalShapeGjkWitness(
      () => origin,
      () => {
        if (nestedDistance === undefined)
          nestedDistance = physicalShapeGjkWitness(
            () => origin,
            () => ({ x: 0, y: 0, z: 2 }),
            0,
          ).distance;
        return second;
      },
      0,
    );
    assert.equal(nestedDistance, 2);
    assert.deepEqual(located, { distance: 5, point: second });
    assert.notEqual(located.point, second);
  });
});
