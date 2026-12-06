import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeOvalCourse } from "./makeOvalCourse";

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

describe("makeOvalCourse", (): void => {
  test("fits two half circles and two straights to the lap length", (): void => {
    // A 400 m lap on a 36.5 m turn radius: the two half circles take 2π·36.5, the two equal straights the rest.
    const oval = makeOvalCourse(400, 36.5);
    near(oval.straight, 200 - Math.PI * 36.5, "straight");
    near(2 * oval.straight + 2 * Math.PI * oval.radius, 400, "length");
    assert.equal(oval.radius, 36.5);
  });

  test("centres the course at the origin, headed along +Z", (): void => {
    const oval = makeOvalCourse(250, 20);
    assert.deepEqual(oval.centre, { x: 0, y: 0, z: 0 });
    assert.equal(oval.heading, 0);
  });

  test("closes a lap of only the turns into a circle with no straight", (): void => {
    near(makeOvalCourse(2 * Math.PI * 10, 10).straight, 0, "no straight");
  });
});
