import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftBodyClosedVolume } from "./prepareSoftBodyClosedVolume";

void test("measures the signed volume of a square tube under translations and reversed winding", () => {
  const floor = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const coordinates = (ring: readonly number[][], offset: number): number[] =>
    [0, 3].flatMap((height) =>
      ring.flatMap(([x, y]) => [x! + offset, y! - offset, height + 2 * offset]),
    );
  const read = prepareSoftBodyClosedVolume(4, 2, "tube");
  assert.equal(read(coordinates(floor, 0)), 12);
  assert.equal(read(coordinates(floor, 1e9)), 12);
  assert.equal(read(coordinates([...floor].reverse(), 1e9)), -12);
});
