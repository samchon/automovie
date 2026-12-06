import type { AutoMovieVector3Tuple, IAutoMovieHumanHandBones } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanHandBonesOf } from "./humanHandBonesOf";
import { humanHandBonesSided } from "./humanHandBonesSided";

describe("humanHandBonesSided", () => {
  const left: IAutoMovieHumanHandBones.IOutput = humanHandBonesOf(
    [12, 840, 230],
    { length: 190, palm: 108, breadth: 95, thumb: 60 },
    "male",
    1,
    [],
  );

  test("hands the canonical side back unchanged", () => {
    assert.equal(humanHandBonesSided(left, 1), left);
  });

  test("reflects every point and material direction across the median plane together", () => {
    const right: IAutoMovieHumanHandBones.IOutput = humanHandBonesSided(left, -1);
    const mirror = (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [p[0], p[1], -p[2]];
    assert.deepEqual(right.fingers.Ring.centres, left.fingers.Ring.centres.map(mirror));
    assert.deepEqual(right.fingers.Index.dorsal, mirror(left.fingers.Index.dorsal));
    assert.deepEqual(right.thumb.centres, left.thumb.centres.map(mirror));
    assert.deepEqual(right.frame.palmar, mirror(left.frame.palmar));
    assert.deepEqual(right.crease, mirror(left.crease));
    assert.equal(right.radialCenter, left.radialCenter);
    // The knuckle stays the reflected middle MCP.
    assert.deepEqual(right.knuckle, right.fingers.Middle.centres[0]);
  });

  test("returns the original hand when reflected twice", () => {
    assert.deepEqual(humanHandBonesSided(humanHandBonesSided(left, -1), -1), left);
  });
});
