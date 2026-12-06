import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareGround } from "./prepareGround";

test("finds no floor for a prop support", () => {
  assert.equal(prepareGround({ kind: "prop", subject: "chair", point: "seat", carries: false }), null);
});

test("reads a level ground as its height, the floor by default", () => {
  assert.equal(prepareGround({ kind: "ground" }), 0);
  assert.equal(prepareGround({ kind: "ground", height: 0.3 }), 0.3);
});

test("reads a framed ground as one frame with its clearance and relative pose", () => {
  const floor = prepareGround({
    kind: "ground",
    frame: { position: { x: 0, y: 0.2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  } as never);
  assert.ok(Array.isArray(floor) && floor.length === 1);
});
