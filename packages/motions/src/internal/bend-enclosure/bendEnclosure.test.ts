import { assert, test } from "../../../../../test/src/support/unit";
import { prepareHumanBendEnclosureCircular } from "./prepareHumanBendEnclosureCircular";
import { prepareHumanBendEnclosureExcess } from "./prepareHumanBendEnclosureExcess";
import { prepareHumanBendEnclosureMiddle } from "./prepareHumanBendEnclosureMiddle";
import { prepareHumanBendEnclosureOuter } from "./prepareHumanBendEnclosureOuter";

test("measures the nearer end of a circular enclosure across zero degrees", (): void => {
  const distance = prepareHumanBendEnclosureCircular([350, 370]);
  assert.deepStrictEqual(
    [-20, -10, 0, 10, 20, 180, 725].map(distance),
    [10, 0, 0, 0, 10, 170, 0],
  );
  const fullTurn = prepareHumanBendEnclosureCircular([20, 380]);
  assert.deepStrictEqual([-450, 20, 200, 540].map(fullTurn), [0, 0, 0, 0]);
});

test("bounds reserved-range excess using the nearest turn of a fitted interval", (): void => {
  const excess = prepareHumanBendEnclosureExcess(-20, 20);
  assert.equal(excess([345, 350]), 0);
  assert.equal(excess([390, 400]), 10);
  assert.equal(excess([320, 330]), 10);
  assert.equal(excess([21, 22]), 1);
  assert.equal(excess([30, 390]), 0);
});

test("contains a middle-angle interior extremum and refuses the singular pole", (): void => {
  const read = prepareHumanBendEnclosureMiddle({ a: 0, b: 0, c: 0.5 });
  const bound = read(0, 180);
  assert.ok(bound);
  // The endpoints both give 0° while the interior sine peak gives asin(1/2).
  assert.ok(bound[0] <= 0 && bound[0] > -0.001);
  assert.ok(bound[1] >= 30 && bound[1] < 30.001);
  for (const pole of [-1, 1])
    assert.equal(prepareHumanBendEnclosureMiddle({ a: pole, b: 0, c: 0 })(0, 1), null);
});

test("orders the signed outer-angle bounds and refuses a vanishing direction", (): void => {
  const y = { a: 1, b: 0, c: 0 };
  const x = { a: 0, b: 0, c: 0 };
  for (const sign of [-1, 1]) {
    const bound = prepareHumanBendEnclosureOuter(y, x, sign)(-120, 120);
    assert.ok(bound);
    const expected: number = sign * 90;
    assert.ok(bound[0] <= expected && expected <= bound[1]);
    assert.ok(bound[1] - bound[0] < 0.001);
  }
  assert.equal(prepareHumanBendEnclosureOuter(x, x, 1)(20, 40), null);
});
