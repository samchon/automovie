import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAuthoredCaptureProfile } from "./IAuthoredCaptureProfile";
import type { IAuthoredCaptureSense } from "./IAuthoredCaptureSense";
import { preparePhysicalAuthoredCenter } from "./preparePhysicalAuthoredCenter";

describe("preparePhysicalAuthoredCenter", () => {
  test("weights the placed segment centres by mass and adds the landed root offset", () => {
    // Body (1 kg) centre (2, 4, 3); the arm (3 kg), turned half about z, (5, 0, 9).
    const input = fixture();
    const center = preparePhysicalAuthoredCenter(input.profile);
    const first = center(input.sense, input.state);
    assert.deepEqual(first, { x: 5, y: 1, z: 7 });
    first.x = 99;
    assert.deepEqual(center(input.sense, input.state), { x: 5, y: 1, z: 7 });
  });

  test("takes the commanded centre over the placed segments", () => {
    const input = fixture();
    const sense: IAuthoredCaptureSense = {
      targets: input.sense.targets,
      command: {
        center: { x: 6, y: 2, z: 3 },
        velocity: { x: 0, y: 0, z: 0 },
        acceleration: { x: 0, y: 0, z: 0 },
      },
    };
    assert.deepEqual(preparePhysicalAuthoredCenter(input.profile)(sense, input.state), {
      x: 6.75,
      y: 2,
      z: 2.5,
    });
  });

  test("adds no offset before a landing", () => {
    const input = fixture();
    assert.deepEqual(
      preparePhysicalAuthoredCenter(input.profile)(input.sense, {
        last: "supported",
        steps: [],
        offsets: {},
      }),
      { x: 4.25, y: 1, z: 7.5 },
    );
  });
});

function fixture(): {
  profile: IAuthoredCaptureProfile;
  sense: IAuthoredCaptureSense;
  state: IAutoMoviePhysicalRecoveryState;
} {
  const neutral: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  function segment(bone: string, mass: number): IAutoMoviePhysicalSegment {
    return {
      bone,
      mass,
      neutral,
      centerOfMass: { x: 1, y: 0, z: 0 },
      inertia: { x: 1, y: 1, z: 1 },
      inertiaRotation: neutral.rotation,
      shapes: [{ kind: "sphere", radius: 0.25, material: "solid", id: bone, transform: neutral }],
    };
  }
  return {
    profile: { mass: 4, segments: [segment("body", 1), segment("arm", 3)] },
    sense: {
      targets: {
        body: { position: { x: 1, y: 4, z: 3 }, rotation: neutral.rotation },
        arm: { position: { x: 6, y: 0, z: 9 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
      },
    },
    state: { last: "supported", steps: [], offsets: {}, rootOffset: { x: 0.75, y: 0, z: -0.5 } },
  };
}
