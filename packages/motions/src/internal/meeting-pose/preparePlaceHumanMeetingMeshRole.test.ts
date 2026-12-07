import type { IAutoMovieMotionHumanMeeting } from "@automovie/interface";

import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { preparePlaceHumanMeetingMeshRole } from "./preparePlaceHumanMeetingMeshRole";

describe("preparePlaceHumanMeetingMeshRole", () => {
  test("places joints and limb goals in the meeting world frame while rotating shift without origin translation", () => {
    // Frame at (10, 2, -5) turned +90 deg about +Y: local (x, y, z) -> rotated (z, y, -x) ? Wait: +90 deg about +Y maps +Z to +X and +X to -Z!
    const placeRole = preparePlaceHumanMeetingMeshRole({
      origin: { x: 10, y: 2, z: -5 },
      yaw: 90,
    });
    const local: IAutoMovieMotionHumanMeeting.IMeshRole = {
      joints: [undefined, { x: 0, y: 1, z: 2 }],
      shift: { x: 0, y: 0, z: 0.5 },
      limbs: {
        leftArm: {
          point: { x: 1, y: 1.2, z: 0 },
          bend: { x: 1, y: 0.9, z: -0.3 },
        },
      },
    };

    const world = placeRole(local);
    assert.equal(world.joints[0], undefined);
    // +90 deg yaw about +Y rotates (0, 1, 2) -> (2, 1, 0), plus origin (10, 2, -5) = (12, 3, -5).
    assert.ok(vclose(world.joints[1]!, { x: 12, y: 3, z: -5 }, 1e-12));
    // Shift (0, 0, 0.5) rotates to (0.5, 0, 0) without adding origin.
    assert.ok(vclose(world.shift, { x: 0.5, y: 0, z: 0 }, 1e-12));
    // leftArm point (1, 1.2, 0) rotates to (0, 1.2, -1) + (10, 2, -5) = (10, 3.2, -6).
    assert.ok(vclose(world.limbs.leftArm!.point, { x: 10, y: 3.2, z: -6 }, 1e-12));
    assert.ok(vclose(world.limbs.leftArm!.bend, { x: 9.7, y: 2.9, z: -6 }, 1e-12));
  });
});
