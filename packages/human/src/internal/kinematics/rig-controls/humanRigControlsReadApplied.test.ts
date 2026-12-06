import type { IAutoMovieHumanPose, IAutoMovieHumanPoseClamp } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanRigControlsReadApplied } from "./humanRigControlsReadApplied";

const RECEIPT: IAutoMovieHumanPoseClamp = { path: "head.jaw.opening", requested: 60, applied: 52.9 };

describe("humanRigControlsReadApplied", () => {
  test("reads a matching clamp's applied value and other controls as authored or neutral", () => {
    const pose: IAutoMovieHumanPose = { head: { jaw: { opening: 60, protrusion: 4 } } };
    assert.equal(humanRigControlsReadApplied(pose, "head.jaw.opening", [RECEIPT]), 52.9);
    assert.equal(humanRigControlsReadApplied(pose, "head.jaw.protrusion", [RECEIPT]), 4);
    assert.equal(humanRigControlsReadApplied(pose, "legs.right.knee.rotation", [RECEIPT]), 0);
  });

  test("refuses a stale, unchanged, unknown or duplicate receipt even for another path", () => {
    const pose: IAutoMovieHumanPose = { head: { jaw: { opening: 60 } } };
    const invalid: readonly (readonly IAutoMovieHumanPoseClamp[])[] = [
      [{ ...RECEIPT, requested: 59 }],
      [{ ...RECEIPT, applied: 60 }],
      [{ ...RECEIPT, path: "unknown" }],
      [RECEIPT, RECEIPT],
    ];
    for (const receipts of invalid)
      assert.throws(
        () => humanRigControlsReadApplied(pose, "legs.right.knee.rotation", receipts),
        /Inconsistent Human clamp receipt/,
      );
  });
});
