import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fitSubdivisionLimit } from "./fitSubdivisionLimit";

describe("fitSubdivisionLimit", () => {
  test("scales an open square's corners by 3 / 2 so their limit lands on the targets", () => {
    // A corner's limit is (previous + 4 corner + next) / 6. The square's two
    // neighbours of a corner cancel, so the limit is 4 / 6 of the control.
    const targets: number[] = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
    const { positions, residual } = fitSubdivisionLimit({
      faces: [[0, 1, 2, 3]],
      targets,
    });
    positions.forEach((value: number, k: number): void =>
      assert.ok(Math.abs(value - 1.5 * targets[k]!) <= 1e-9, `${k}: ${value}`),
    );
    // The tolerance is 1e-10 of the 2 m extent.
    assert.ok(residual <= 2e-10);
  });

  test("keeps pinned controls on their targets", () => {
    const targets: number[] = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
    const { positions, residual } = fitSubdivisionLimit({
      faces: [[0, 1, 2, 3]],
      targets,
      pinned: [true, true, true, true],
    });
    assert.deepEqual(positions, targets);
    assert.equal(residual, 0);
  });
});
