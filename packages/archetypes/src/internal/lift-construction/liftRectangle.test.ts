import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { liftRectangle } from "./liftRectangle";

test("lists the corners counterclockwise from the lower-left edge pair", (): void => {
  assert.deepEqual(liftRectangle(-0.5, 0, 0.5, 2.1), [
    { x: -0.5, y: 0 },
    { x: 0.5, y: 0 },
    { x: 0.5, y: 2.1 },
    { x: -0.5, y: 2.1 },
  ]);
});
