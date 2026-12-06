import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_BEND_ENCLOSURE_SLACK } from "./HUMAN_BEND_ENCLOSURE_SLACK";
import { prepareHumanBendEnclosureMiddle } from "./prepareHumanBendEnclosureMiddle";

test("contains an interior sine peak the interval's ends miss", (): void => {
  // sin(θ)/2 is 0 at both ends of [0°, 180°] and peaks at 1/2 at 90°: asin
  // gives 0° and 30°, each widened by the slack.
  const bound = prepareHumanBendEnclosureMiddle({ a: 0, b: 0, c: 0.5 })(0, 180)!;
  assert.equal(bound[0], -HUMAN_BEND_ENCLOSURE_SLACK);
  assert.ok(Math.abs(bound[1] - (30 + HUMAN_BEND_ENCLOSURE_SLACK)) < 1e-12);
});

test("contains every sampled middle angle of the interval", (): void => {
  const sine = { a: 0.1, b: 0.4, c: -0.3 };
  const [low, high] = prepareHumanBendEnclosureMiddle(sine)(-50, 140)!;
  for (let angle: number = -50; angle <= 140; angle += 1) {
    const turn: number = (angle * Math.PI) / 180;
    const middle: number =
      (Math.asin(sine.a + sine.b * Math.cos(turn) + sine.c * Math.sin(turn)) * 180) / Math.PI;
    assert.ok(middle >= low && middle <= high, `${angle}°`);
  }
});

test("refuses an interval whose angle reaches the singular pole, and admits one just short of it", (): void => {
  for (const pole of [-1, 1])
    assert.equal(prepareHumanBendEnclosureMiddle({ a: pole, b: 0, c: 0 })(0, 1), null);
  assert.notEqual(prepareHumanBendEnclosureMiddle({ a: 0.999, b: 0, c: 0 })(0, 1), null);
});
