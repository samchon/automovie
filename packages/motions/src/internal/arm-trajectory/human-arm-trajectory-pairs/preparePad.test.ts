import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePad } from "./preparePad";

describe("preparePad", () => {
  test("places a hand-local contact point by the hand's rotation from the wrist", () => {
    // A quarter turn about +y carries hand-local +x to world -z.
    const hand = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const pad: IAutoMovieVector3 = preparePad({ x: 0.05, y: -0.08, z: 0 })({
      wrist: { x: 0.3, y: 1.1, z: 0.2 },
      hand,
    });
    for (const [actual, expected] of [
      [pad.x, 0.3],
      [pad.y, 1.1 - 0.08],
      [pad.z, 0.2 - 0.05],
    ] as const)
      assert.ok(Math.abs(actual - expected) < 1e-12);
  });

  test("keeps the contact's distance from the wrist", () => {
    const contact: IAutoMovieVector3 = { x: 0.02, y: -0.09, z: 0.03 };
    const wrist: IAutoMovieVector3 = { x: -0.2, y: 1.3, z: 0.1 };
    const pad = preparePad(contact)({
      wrist,
      hand: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: -2, z: 0.5 })(133),
    });
    assert.ok(
      Math.abs(
        Math.hypot(pad.x - wrist.x, pad.y - wrist.y, pad.z - wrist.z) -
          Math.hypot(contact.x, contact.y, contact.z),
      ) < 1e-12,
    );
  });
});
