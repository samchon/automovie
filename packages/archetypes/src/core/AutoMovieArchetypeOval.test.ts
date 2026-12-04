import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeOval as Oval } from "../index";

describe("Oval track", (): void => {
  test("fits two half circles and two straights to the lap length", (): void => {
    const track: Oval.IOval = Oval.lapped(400, 36.5);
    const straight: number = 200 - Math.PI * 36.5;
    assert.ok(Math.abs(track.straight - straight) <= 1e-9);
    assert.ok(Math.abs(Oval.length(track) - 400) <= 1e-9);
  });

  test("locates the joins, wraps the lap and offsets lanes outward", (): void => {
    const track: Oval.IOval = Oval.lapped(400, 36.5);
    const straight: number = 200 - Math.PI * 36.5;
    for (const [distance, lane, x, z] of [
      [0, 0, -36.5, -straight / 2],
      [straight, 0, -36.5, straight / 2],
      [straight + Math.PI * 36.5, 0, 36.5, straight / 2],
      [0, 1.5, -38, -straight / 2],
      [400, 0, -36.5, -straight / 2],
    ] as const) {
      const point: ReturnType<typeof Oval.point> = Oval.point(track, distance, lane);
      assert.ok(Math.hypot(point.x - x, point.z - z) <= 1e-9, `Station ${distance}, lane ${lane}`);
    }
  });
});
