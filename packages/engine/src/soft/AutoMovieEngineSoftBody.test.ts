import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineSoftBody } from "../index";

describe("AutoMovieEngineSoftBody", (): void => {
  test("finds row-major particle neighbours and marks off-lattice positions", (): void => {
    assert.deepEqual(
      [1, 7, 9].map((at: number): number =>
        AutoMovieEngineSoftBody.softBodyNeighbourOf(4, 3, 1, 1, at),
      ),
      [6, 10, 7],
      "neighbours on the lattice",
    );
    assert.deepEqual(
      [8, 10].map((at: number): number =>
        AutoMovieEngineSoftBody.softBodyNeighbourOf(4, 3, 1, 1, at),
      ),
      [-1, -1],
      "neighbours off the lattice",
    );
  });

  test("measures Euclidean distance between indexed soft-body particles", (): void => {
    const values: number[] = [0, 0, 0, 3, 4, 12];
    assert.deepEqual(
      AutoMovieEngineSoftBody.softBodyParticleDistance(values, 0, 1),
      13,
      "3-4-12",
    );
    assert.deepEqual(
      AutoMovieEngineSoftBody.softBodyParticleDistance(values, 1, 0),
      13,
      "reversed",
    );
    assert.deepEqual(
      AutoMovieEngineSoftBody.softBodyParticleDistance(values, 1, 1),
      0,
      "itself",
    );
  });
});
