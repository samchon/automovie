import type { IAutoMovieMotionHumanHeld } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanHeldGrip } from "./humanHeldGrip";

describe("humanHeldGrip", () => {
  // A prop held at its own origin, offering no affordance.
  const placed: Pick<IAutoMovieMotionHumanHeld.IHeld, "frame" | "affordances"> = {
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    affordances: [],
  };

  test("grips the prop with its own hand through the whole action", () => {
    assert.deepEqual(humanHeldGrip({ ...placed, prop: "cup", side: "left" }), {
      part: "leftHand",
      kind: "grip",
      start: 0,
      end: 1,
      support: { kind: "prop", subject: "cup" },
    });
    assert.equal(humanHeldGrip({ ...placed, prop: "pen", side: "right", site: "barrel" }).part, "rightHand");
  });
});
