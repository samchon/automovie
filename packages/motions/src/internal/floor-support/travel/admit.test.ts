import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { admit } from "./admit";

describe("admit", () => {
  test("tags an untagged count or place", () => {
    assert.deepEqual(admit({ toward: "left", halfTurns: 2 }), {
      toward: "left",
      type: "halfTurns",
      halfTurns: 2,
    });
    assert.deepEqual(admit({ toward: "right", end: "prone", to: { x: 1, y: 0, z: 2 } }), {
      toward: "right",
      end: "prone",
      type: "to",
      to: { x: 1, y: 0, z: 2 },
    });
  });

  test("keeps a tag that matches its destination", () => {
    assert.deepEqual(admit({ toward: "left", type: "halfTurns", halfTurns: 3 }), {
      toward: "left",
      type: "halfTurns",
      halfTurns: 3,
    });
    assert.equal(admit({ toward: "left", type: "to", to: { x: 0, y: 0, z: 1 } }).type, "to");
  });

  const refused = (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "parameter" &&
    error.axis === "halfTurns";
  test("refuses both destinations, neither, or a tag that disagrees", () => {
    assert.throws(() => admit({ toward: "left", halfTurns: 2, to: { x: 1, y: 0, z: 0 } }), refused);
    assert.throws(() => admit({ toward: "left" }), refused);
    assert.throws(() => admit({ toward: "left", type: "to", halfTurns: 2 }), refused);
    assert.throws(() => admit({ toward: "left", type: "halfTurns", to: { x: 1, y: 0, z: 0 } }), refused);
  });
});
