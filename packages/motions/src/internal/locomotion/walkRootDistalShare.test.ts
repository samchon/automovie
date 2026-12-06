import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalSegment,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkRootDistalShare } from "./walkRootDistalShare";

test("scales the legs' rotated mass moments by both legs and total body mass", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const source = body.profile.segments[0]!;
  const segment = (bone: string, mass: number, y: number): IAutoMoviePhysicalSegment => ({
    ...source,
    bone,
    mass,
    neutral: {
      position: { x: 0, y, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    centerOfMass: { x: 0, y: 0, z: 0 },
  });
  const lower = segment("rightLowerLeg", 5, 0.35);
  lower.centerOfMass = { x: 0.25, y: 0, z: 0 };
  lower.neutral.rotation = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
  const share: number = walkRootDistalShare({
    ...body,
    measure: { ...body.measure, hipHeight: 1, ankleHeight: 0.2 },
    profile: {
      ...body.profile,
      mass: 50,
      segments: [
        segment("leftUpperLeg", 5, 0.8),
        lower,
        segment("leftToes", 2, 0.2),
        segment("spine", 38, 0.9),
      ],
    },
  });
  // The rotated lower-leg center is at 0.60 m. The leg moments sum to 4.6 kg·m.
  assert.ok(Math.abs(share - 0.0575) < 1e-12);
});
