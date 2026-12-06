import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLegSectionProportionAt } from "./humanLegSectionProportionAt";
import { humanLegSectionProportionBox } from "./humanLegSectionProportionBox";

describe("leg section proportions", () => {
  test("interpolates between ankle rows and holds the terminal proportions", () => {
    const middle = humanLegSectionProportionAt(0.075);
    close(middle.ratio, 0.863);
    close(middle.fullness, 0.261);
    assert.deepEqual(humanLegSectionProportionAt(0), { ratio: 0.812, fullness: 0.266 });
    assert.deepEqual(humanLegSectionProportionAt(1), { ratio: 0.942, fullness: 0.272 });
  });

  test("recovers the prescribed tape girth and scales both box dimensions", () => {
    const first = humanLegSectionProportionBox(340, 0.075);
    close(first.breadth / first.depth, 0.863);

    // The diamond touches the side midpoints. The rectangular tape touches the corners.
    const diamond = 2 * Math.hypot(first.breadth, first.depth);
    const rectangle = 2 * (first.breadth + first.depth);
    close(diamond * 0.739 + rectangle * 0.261, 340);

    const twice = humanLegSectionProportionBox(680, 0.075);
    close(twice.breadth, 2 * first.breadth);
    close(twice.depth, 2 * first.depth);
  });
});

function close(actual: number, expected: number): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${actual} differs from ${expected}`);
}
