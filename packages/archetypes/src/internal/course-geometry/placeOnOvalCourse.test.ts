import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { placeOnOvalCourse } from "./placeOnOvalCourse";

test("places both straight joins and wraps signed distances at the turn apex", (): void => {
  const oval: Parameters<typeof placeOnOvalCourse>[0] = {
    centre: { x: 0, y: 1, z: 0 },
    heading: 0,
    straight: 6,
    radius: 2,
  };
  const lap: number = 12 + 4 * Math.PI;
  const apex: number = 6 + Math.PI;
  for (const [distance, offset, x, z] of [
    [0, 0, -2, -3],
    [6, 0, -2, 3],
    [6 + 2 * Math.PI, 0, 2, 3],
    [apex, 1, 0, 6],
    [apex - lap, 1, 0, 6],
    [lap, 0, -2, -3],
  ] satisfies [number, number, number, number][]) {
    const point = placeOnOvalCourse(oval, distance, offset);
    assert(Math.hypot(point.x - x, point.y - 1, point.z - z) <= 1e-12);
  }
});
