import type {
  IAutoMovieBone,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFixture } from "../../../../../tooling/test-runner/src/support/engine/fixtures/IHumanFixture";
import { humanFixture } from "../../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureHumanoidBodyWithSurfaces } from "./measureHumanoidBodyWithSurfaces";

const OFFSET: IAutoMovieVector3 = { x: 0.4, y: 0, z: -0.25 };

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

describe("measureHumanoidBodyWithSurfaces", (): void => {
  const rig = humanFixture.rig("m-average");

  test("returns ordered anatomical heights and unit surface normals invariant under horizontal shift", (): void => {
    const baseline = measureHumanoidBodyWithSurfaces(rig.skeleton, rig.profile);
    const heights: number[] = [
      baseline.measure.ankleHeight,
      baseline.measure.hipHeight,
      baseline.measure.chestHeight,
      baseline.measure.shoulderHeight,
      baseline.measure.eyeHeight,
      baseline.measure.stature,
    ];
    for (let i = 1; i < heights.length; ++i) {
      assert.ok(heights[i - 1]! < heights[i]!, `height[${i}]`);
    }
    for (const [name, frame] of Object.entries(baseline.surfaces.regions)) {
      assert.ok(Math.abs(Math.hypot(frame.normal.x, frame.normal.y, frame.normal.z) - 1) <= 1e-9, name);
    }

    const moved = shifted(rig);
    const again = measureHumanoidBodyWithSurfaces(moved.skeleton, moved.profile);
    assert.ok(Math.abs(again.measure.stature - baseline.measure.stature) <= 1e-9);
    assert.ok(Math.abs(again.surfaces.regions.chest.point.z - baseline.surfaces.regions.chest.point.z) <= 1e-9);
  });

  test("reads neutral collider bounds once across both body measure and surface resolution", (): void => {
    let shapeReads = 0;
    const countedSegments: IAutoMoviePhysicalSegment[] = rig.profile.segments.map(
      (segment): IAutoMoviePhysicalSegment => {
        const clone: IAutoMoviePhysicalSegment = { ...segment };
        Object.defineProperty(clone, "shapes", {
          enumerable: true,
          get(): IAutoMoviePhysicalSegment["shapes"] {
            shapeReads += 1;
            return segment.shapes;
          },
        });
        return clone;
      },
    );
    const countedProfile: IAutoMoviePhysicalProfile = {
      ...rig.profile,
      segments: countedSegments,
    };
    measureHumanoidBodyWithSurfaces(rig.skeleton, countedProfile);
    // prepareHumanoidNeutralBounds scans each segment's shapes once, and resolveHumanoidSurfaces
    // inspects only the head segment's shapes once for ear rays (never rescanning the full segment list).
    assert.ok(shapeReads <= rig.profile.segments.length + 2, `shapeReads=${shapeReads} vs segments=${rig.profile.segments.length}`);
  });
});
