import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathCrownShare } from "./humanHeadMathCrownShare";

test("Crown share follows the unit ellipse above its centre", () => {
  const centre: number = 100;
  const top: number = 40;
  assert.equal(humanHeadMathCrownShare(centre, centre, top), 1);
  assert.ok(
    Math.abs(
      humanHeadMathCrownShare(centre + 0.6 * top, centre, top) - 0.8,
    ) < 1e-15,
  );
  assert.equal(humanHeadMathCrownShare(centre + top, centre, top), 0);
  assert.equal(humanHeadMathCrownShare(centre + 2 * top, centre, top), 0);
});

test("Crown share continues below its centre on the osculating parabola", () => {
  // The ellipse sqrt(1 - u^2) has value 1, slope 0 and curvature -1 at u = 0;
  // the parabola 1 - u^2 / 2 shares all three.
  const centre: number = 0;
  const top: number = 10;
  assert.equal(humanHeadMathCrownShare(-5, centre, top), 1 - 0.25 / 2);
  assert.equal(humanHeadMathCrownShare(-20, centre, top), 1 - 4 / 2);
  const e: number = 1e-4;
  const above: number = humanHeadMathCrownShare(e * top, centre, top);
  const below: number = humanHeadMathCrownShare(-e * top, centre, top);
  assert.ok(Math.abs(above - below) < 1e-12);
});

test("Crown share is held at its floor below the centre only", () => {
  assert.equal(humanHeadMathCrownShare(-30, 0, 10, 0.25), 0.25);
  assert.equal(humanHeadMathCrownShare(-5, 0, 10, 0.25), 0.875);
  assert.equal(humanHeadMathCrownShare(10, 0, 10, 0.25), 0);
});
