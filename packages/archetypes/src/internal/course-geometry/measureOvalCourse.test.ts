import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureOvalCourse } from "./measureOvalCourse";

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

describe("measureOvalCourse", (): void => {
  test("adds two straights and two half circles along the rail", (): void => {
    // The IAAF standard track's reference line: straights 84.39 m, turns of 36.5 m radius, about 398.13 m.
    near(measureOvalCourse({ centre: { x: 0, y: 0, z: 0 }, heading: 0, straight: 84.39, radius: 36.5 }), 168.78 + 73 * Math.PI, "standard track");
  });

  test("ignores where the course sits and which way it heads", (): void => {
    const here: number = measureOvalCourse({ centre: { x: 0, y: 0, z: 0 }, heading: 0, straight: 50, radius: 10 });
    const there: number = measureOvalCourse({ centre: { x: 30, y: 2, z: -7 }, heading: 135, straight: 50, radius: 10 });
    assert.equal(there, here);
    near(here, 100 + 20 * Math.PI, "lap");
  });

  test("measures a circle's circumference when the straights are empty", (): void => {
    near(measureOvalCourse({ centre: { x: 0, y: 0, z: 0 }, heading: 0, straight: 0, radius: 3 }), 6 * Math.PI, "circle");
  });
});
