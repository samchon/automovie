import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ICarryHold } from "./ICarryHold";
import { carryBetween } from "./carryBetween";

/** A grip offset from the root. */
function grip(side: "left" | "right", position: IAutoMovieVector3): ICarryHold {
  return {
    side,
    surface: "grip",
    target: {
      type: "offset",
      of: { type: "root" },
      transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
  };
}

test("takes the handle's resistance midway between the grips, unturned in the root frame", () => {
  const target = carryBetween([
    grip("left", { x: 0.25, y: 1, z: 0.4 }),
    grip("right", { x: -0.25, y: 1.5, z: 0.4 }),
  ]);
  assert.equal(target.type, "offset");
  if (target.type !== "offset") return;
  assert.deepEqual(target.of, { type: "root" });
  // Dyadic coordinates keep the midpoint exact.
  assert.deepEqual(target.transform.position, { x: 0, y: 1.25, z: 0.4 });
  assert.deepEqual(target.transform.rotation, { x: 0, y: 0, z: 0, w: 1 });
});
