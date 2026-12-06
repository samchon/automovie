import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildingRectangle } from "./buildingRectangle";

test("lists the corners counterclockwise from the lower-left corner", (): void => {
  assert.deepEqual(buildingRectangle(1, 2, 3, 4), [
    { x: 1, y: 2 },
    { x: 4, y: 2 },
    { x: 4, y: 6 },
    { x: 1, y: 6 },
  ]);
});

test("encloses a positive area equal to width times height", (): void => {
  const corners = buildingRectangle(-0.5, 0.25, 1.5, 2);
  let twice: number = 0;
  corners.forEach((a, i): void => {
    const b = corners[(i + 1) % corners.length];
    if (b !== undefined) twice += a.x * b.y - b.x * a.y;
  });
  assert.equal(twice / 2, 1.5 * 2);
});
