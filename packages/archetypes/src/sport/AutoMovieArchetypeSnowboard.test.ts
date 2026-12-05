import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeSnowboard } from "./AutoMovieArchetypeSnowboard";

test("publishes the stock stance and distinct left and right edge sites", (): void => {
  const board = AutoMovieArchetypeSnowboard.create();
  const front = board.affordance("frontBinding").frame.translation;
  const rear = board.affordance("rearBinding").frame.translation;
  const left = board.affordance("leftEdge").frame.translation;
  const right = board.affordance("rightEdge").frame.translation;
  assert.deepEqual(front, { x: 0, y: 0.027, z: -0.265 });
  assert.deepEqual(rear, { x: 0, y: 0.027, z: 0.265 });
  assert.deepEqual(left, { x: 0.125, y: 0, z: 0 });
  assert.deepEqual(right, { x: -0.125, y: 0, z: 0 });
});
