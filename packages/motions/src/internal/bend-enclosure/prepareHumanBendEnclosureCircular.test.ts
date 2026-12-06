import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBendEnclosureCircular } from "./prepareHumanBendEnclosureCircular";

test("measures the nearer end of a circular enclosure across zero degrees", (): void => {
  const distance = prepareHumanBendEnclosureCircular([350, 370]);
  assert.deepStrictEqual(
    [-20, -10, 0, 10, 20, 180, 725].map(distance),
    [10, 0, 0, 0, 10, 170, 0],
  );
});

test("keeps every angle inside an enclosure of a full turn or more", (): void => {
  const fullTurn = prepareHumanBendEnclosureCircular([20, 380]);
  assert.deepStrictEqual([-450, 20, 200, 540].map(fullTurn), [0, 0, 0, 0]);
});

test("never measures farther than half the turn left outside the enclosure", (): void => {
  const distance = prepareHumanBendEnclosureCircular([0, 60]);
  for (let angle: number = -720; angle <= 720; angle += 15)
    assert.ok(distance(angle) <= (360 - 60) / 2, `${angle}°`);
  assert.equal(distance(210), 150);
});
