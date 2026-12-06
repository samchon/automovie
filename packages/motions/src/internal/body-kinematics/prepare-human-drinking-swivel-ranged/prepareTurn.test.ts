import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareTurn } from "./prepareTurn";

test("turns a plane direction counter-clockwise by the angle", () => {
  const quarter = prepareTurn(Math.PI / 2);
  const [x, y] = quarter([1, 0]);
  assert.ok(Math.abs(x) < 1e-15 && Math.abs(y - 1) < 1e-15);
});

test("keeps length, and a turn followed by its opposite returns the direction", () => {
  const by: number = 0.7;
  const there = prepareTurn(by);
  const back = prepareTurn(-by);
  const h: [number, number] = [0.3, -1.2];
  const turned = there(h);
  assert.ok(Math.abs(Math.hypot(...turned) - Math.hypot(...h)) < 1e-15);
  const returned = back(turned);
  assert.ok(Math.abs(returned[0] - h[0]) < 1e-15 && Math.abs(returned[1] - h[1]) < 1e-15);
});
