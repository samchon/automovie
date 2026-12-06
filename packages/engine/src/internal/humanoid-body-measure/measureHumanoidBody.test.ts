import type { IAutoMovieBodyMeasure, IAutoMovieBone, IAutoMoviePhysicalSegment, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanFixture } from "../../../../../tooling/test-runner/src/support/engine/fixtures/IHumanFixture";
import { humanFixture } from "../../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanoidNeutralBounds } from "../kinematics/rest-geometry/prepareHumanoidNeutralBounds";
import { measureHumanoidBody } from "./measureHumanoidBody";

// A horizontal shift of the whole rig and every collider, metres.
const OFFSET: IAutoMovieVector3 = { x: 0.5, y: 0, z: -0.3 };

function shifted({ skeleton, profile }: Pick<IHumanFixture, "skeleton" | "profile">): Pick<IHumanFixture, "skeleton" | "profile"> {
  return {
    skeleton: {
      ...skeleton,
      bones: skeleton.bones.map((bone: IAutoMovieBone): IAutoMovieBone =>
        bone.parent === null
          ? {
              ...bone,
              rest: {
                ...bone.rest,
                translation: {
                  x: bone.rest.translation.x + OFFSET.x,
                  y: bone.rest.translation.y + OFFSET.y,
                  z: bone.rest.translation.z + OFFSET.z,
                },
              },
            }
          : bone,
      ),
    },
    profile: {
      ...profile,
      segments: profile.segments.map((segment: IAutoMoviePhysicalSegment): IAutoMoviePhysicalSegment => ({
        ...segment,
        neutral: {
          ...segment.neutral,
          position: {
            x: segment.neutral.position.x + OFFSET.x,
            y: segment.neutral.position.y + OFFSET.y,
            z: segment.neutral.position.z + OFFSET.z,
          },
        },
      })),
    },
  };
}

function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-9, `${label}.${axis}: received ${actual[axis]}, expected ${expected[axis]}`);
}

describe("measureHumanoidBody", () => {
  const rig = humanFixture.rig("m-average");
  const measure: IAutoMovieBodyMeasure = measureHumanoidBody(rig.skeleton, rig.profile);

  test("reads the same measure after a horizontal shift of the rig and its colliders", () => {
    const moved = shifted(rig);
    const again: IAutoMovieBodyMeasure = measureHumanoidBody(moved.skeleton, moved.profile);
    for (const key of Object.keys(measure) as (keyof IAutoMovieBodyMeasure)[])
      assert.ok(Math.abs(again[key] - measure[key]) <= 1e-9, `${key}: received ${again[key]}, expected ${measure[key]}`);
  });

  test("reads the same measure from precomputed neutral bounds", () => {
    assert.deepEqual(measureHumanoidBody(rig.skeleton, rig.profile, prepareHumanoidNeutralBounds(rig.profile)), measure);
  });

  test("orders the body's heights from the ankle to the crown", () => {
    const heights: number[] = [measure.ankleHeight, measure.hipHeight, measure.chestHeight, measure.shoulderHeight, measure.eyeHeight, measure.stature];
    for (let i: number = 1; i < heights.length; ++i) assert.ok(heights[i - 1]! < heights[i]!, `height ${i}`);
  });
});
