import type { IAutoMovieHumanCanonicalBody, IAutoMoviePhysicalSegment, IAutoMovieRigidTransform } from "@automovie/interface";

import { M_AVERAGE } from "../../../../../../tooling/test-runner/src/support/people/M_AVERAGE";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanCanonicalBodyPrepare } from "../../canonical-body/canonical-body/humanCanonicalBodyPrepare";
import { readHumanPhysicalSoleLowering } from "./readHumanPhysicalSoleLowering";

const BODY: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(M_AVERAGE.params, { id: "m-average", mass: M_AVERAGE.mass });
const POSES: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
  BODY.profile.segments.map((segment: IAutoMoviePhysicalSegment): [string, IAutoMovieRigidTransform] => [segment.bone, segment.neutral]),
);
const FOOT: IAutoMovieRigidTransform = POSES["leftFoot"]!;

// The resting left foot moved by (x, y, z), metres.
function moved(x: number, y: number, z: number): IAutoMovieRigidTransform {
  return { position: { x: FOOT.position.x + x, y: FOOT.position.y + y, z: FOOT.position.z + z }, rotation: FOOT.rotation };
}

describe("readHumanPhysicalSoleLowering", () => {
  test("needs no drop for the foot where it rests", () => {
    const drop: number | null = readHumanPhysicalSoleLowering(BODY.profile, POSES, "left", FOOT);
    assert.notEqual(drop, null);
    assert.ok(Math.abs(drop!) <= 1e-12);
  });

  test("drops the body by as much as the foot is set straight down", () => {
    const drop: number | null = readHumanPhysicalSoleLowering(BODY.profile, POSES, "left", moved(0, -0.02, 0));
    assert.notEqual(drop, null);
    assert.ok(Math.abs(drop! - 0.02) <= 1e-12);
  });

  test("finds no drop when the foot lies farther across than a shank's length", () => {
    assert.equal(readHumanPhysicalSoleLowering(BODY.profile, POSES, "left", moved(2, 0, 0)), null);
  });
});
