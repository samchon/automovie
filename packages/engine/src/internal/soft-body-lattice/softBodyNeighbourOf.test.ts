import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softBodyNeighbourOf } from "./softBodyNeighbourOf";

test("finds the row-major neighbours of a 3 x 2 lattice's top middle", () => {
  // Particles 0 1 2 on row 0 and 3 4 5 on row 1; the source is particle 1.
  assert.deepEqual(
    Array.from({ length: 12 }, (_, at: number): number =>
      softBodyNeighbourOf(3, 2, 1, 0, at),
    ),
    [0, 2, -1, 4, -1, -1, 3, 5, -1, -1, -1, -1],
  );
});

test("finds a bending neighbour two columns away inside the lattice", () => {
  assert.equal(softBodyNeighbourOf(3, 2, 0, 1, 9), 5);
  assert.equal(softBodyNeighbourOf(3, 2, 2, 1, 8), 3);
});
