import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import type { IAuthoredCaptureProfile } from "./IAuthoredCaptureProfile";
import type { IAuthoredCaptureSense } from "./IAuthoredCaptureSense";
import { preparePhysicalAuthoredCapture } from "./preparePhysicalAuthoredCapture";
import { preparePhysicalAuthoredCenter } from "./preparePhysicalAuthoredCenter";

describe("authored physical capture", () => {
  it("uses the mass-weighted placed centres and landed root offset for a resting command", () => {
    const input = fixture();
    const center = preparePhysicalAuthoredCenter(input.profile);
    const capture = preparePhysicalAuthoredCapture(input.profile);
    const first = center(input.sense, input.state);
    assert.deepEqual(first, { x: 5, y: 1, z: 7 });
    first.x = 99;
    assert.deepEqual(center(input.sense, input.state), { x: 5, y: 1, z: 7 });
    assert.deepEqual(capture(input.sense, input.state, 2), {
      position: { x: 5, z: 7 },
      velocity: { x: 0, z: 0 },
    });
  });

  it("uses the authored command and its horizontal derivatives when available", () => {
    const input = fixture();
    const sense: IAuthoredCaptureSense = {
      targets: input.sense.targets,
      command: {
        center: { x: 6, y: 2, z: 3 },
        velocity: { x: 4, y: 99, z: -6 },
        acceleration: { x: 2, y: -9, z: 8 },
      },
    };
    assert.deepEqual(preparePhysicalAuthoredCenter(input.profile)(sense, input.state), {
      x: 6.75,
      y: 2,
      z: 2.5,
    });
    assert.deepEqual(preparePhysicalAuthoredCapture(input.profile)(sense, input.state, 2), {
      position: { x: 8.75, z: -0.5 },
      velocity: { x: 5, z: -2 },
    });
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
