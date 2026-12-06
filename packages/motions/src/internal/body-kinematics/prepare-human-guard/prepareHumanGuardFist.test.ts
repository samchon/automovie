import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanGuardFist } from "./prepareHumanGuardFist";

describe("prepareHumanGuardFist", () => {
  // A head facing +z with its right side out along +x: the jaw at 1.5 m, the
  // ear 8 cm out and 10 cm up, the shoulder 20 cm out.
  const at = {
    jaw: { x: 0, y: 1.5, z: 0 },
    outward: { x: 1, y: 0, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
    ear: { x: 0.08, y: 1.6, z: 0 },
    shoulder: { x: 0.2, y: 1.4, z: 0 },
  };
  // A 4 cm forearm radius and a 26 cm forearm put the fist 2 × 0.04 +
  // 0.26 / 4 = 0.145 m ahead of the jaw.
  const arm = { forearmRadius: 0.04, forearm: 0.26 };

  function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(
        Math.abs(actual[axis] - expected[axis]) < 1e-12,
        `${axis}: ${actual[axis]} against ${expected[axis]}`,
      );
  }

  test("holds a rear fist at ear height a forearm radius outside the ear", () => {
    close(prepareHumanGuardFist({ ...arm, leading: 0, boxing: false })(at), {
      x: 0.08 + 0.04,
      y: 1.6,
      z: 0.145,
    });
  });

  test("holds a lead fist in front of a shoulder that lies beyond the ear", () => {
    close(prepareHumanGuardFist({ ...arm, leading: 1, boxing: false })(at), {
      x: 0.2,
      y: 1.6,
      z: 0.145,
    });
    // A shoulder turned inside the head keeps the lead fist outside the ear.
    close(
      prepareHumanGuardFist({ ...arm, leading: 1, boxing: false })({
        ...at,
        shoulder: { x: 0.05, y: 1.4, z: 0 },
      }),
      { x: 0.12, y: 1.6, z: 0.145 },
    );
  });

  test("blends a partly leading fist between the lead and rear places", () => {
    close(prepareHumanGuardFist({ ...arm, leading: 0.25, boxing: false })(at), {
      x: 0.2 * 0.25 + 0.12 * 0.75,
      y: 1.6,
      z: 0.145,
    });
  });

  test("tucks a boxing guard half a radius closer, between ear and jaw", () => {
    // Leading by half hugs the ear by a zero radius share.
    close(prepareHumanGuardFist({ ...arm, leading: 0.5, boxing: true })(at), {
      x: 0.08,
      y: 1.55,
      z: 0.145 - 0.02,
    });
    // A rear boxing hand hugs half a radius out; a lead one half a radius in.
    close(prepareHumanGuardFist({ ...arm, leading: 0, boxing: true })(at), {
      x: 0.08 + 0.02,
      y: 1.55,
      z: 0.125,
    });
    close(prepareHumanGuardFist({ ...arm, leading: 1, boxing: true })(at), {
      x: 0.08 - 0.02,
      y: 1.55,
      z: 0.125,
    });
  });

  test("reads an ear inside the jaw's side as no distance outside it", () => {
    close(
      prepareHumanGuardFist({ ...arm, leading: 0, boxing: false })({
        ...at,
        ear: { x: -0.05, y: 1.6, z: 0 },
      }),
      { x: 0.04, y: 1.6, z: 0.145 },
    );
  });
});
