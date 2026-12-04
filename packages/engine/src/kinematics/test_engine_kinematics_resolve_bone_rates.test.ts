import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  type AutoMovieEngineKinematicsTypes,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { vclose } from "../../../../test/src/features/internal/vclose";

export function test_engine_kinematics_resolve_bone_rates(): void {
  const skeleton: IAutoMovieSkeleton = rig();
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieEngineKinematics.indexSkeletonTopology(skeleton);
  const pose: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: [],
  };
  const resolve = AutoMovieEngineKinematics.prepareResolvePose(
    skeleton,
    undefined,
    undefined,
    topology,
  );
  const read =
    AutoMovieEngineKinematics.prepareResolveAutoMovieBoneRates(topology);
  const rest: Bones = indexed(resolve(pose));
  const local: LocalRates = declared(rest);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const still: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsRootRate =
    {
      position: zero,
      linear: zero,
      angular: zero,
    };
  const precision: number = 64 * Number.EPSILON * 32;
  const root: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsRootRate =
    {
      position: { x: 11, y: -7, z: 2 },
      linear: { x: 3, y: -4, z: 1 },
      angular: { x: 0, y: 0, z: 2 },
    };

  // Differentiating (11,-7,2)+Rz(theta)*(d,0,0) at theta=pi/2
  // gives (-2d,0,0), before the independent root translation rate.
  const turned: Bones = indexed(
    resolve({
      ...pose,
      root: {
        translation: root.position,
        rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
        scale: { x: 2, y: 3, z: 4 },
      },
    }),
  );
  const rigid: Rates = available(read(turned, local, root));
  const translated: Rates = available(
    read(turned, local, {
      ...root,
      angular: zero,
    }),
  );
  const constant: Rates = available(read(rest, local, still));
  const distances: readonly [AutoMovieHumanoidBone, number][] = [
    ["hips", 2],
    ["spine", 5],
    ["chest", 10],
  ];
  for (const [name, distance] of distances) {
    assert.ok(
      vclose(turned[AutoMovieEngineBoneIndex[name]]!.worldPosition, { x: 11, y: -7 + distance, z: 2 }, precision),
      `${name}: native quarter-turned unscaled origin`,
    );
    assert.ok(
      vclose(rigid[AutoMovieEngineBoneIndex[name]]!.linear, { x: 3 - 2 * distance, y: -4, z: 1 }, precision) &&
    vclose(rigid[AutoMovieEngineBoneIndex[name]]!.angular, { x: 0, y: 0, z: 2 }, precision),
      `${name}: simultaneous root spin and translation`,
    );
    assert.ok(
      vclose(translated[AutoMovieEngineBoneIndex[name]]!.linear, { x: 3, y: -4, z: 1 }, precision) &&
    vclose(translated[AutoMovieEngineBoneIndex[name]]!.angular, zero, precision),
      `${name}: pure root translation`,
    );
    assert.ok(
      vclose(constant[AutoMovieEngineBoneIndex[name]]!.linear, zero, 0) &&
    vclose(constant[AutoMovieEngineBoneIndex[name]]!.angular, zero, 0),
      `${name}: the native constant consumer's explicit zero rates`,
    );
  }

  // The middle joint turns about its own fixed origin. Its distal origin
  // follows (5+5*cos(theta),5*sin(theta),0), whose derivative is independent.
  const hinge: Bones = indexed(
    resolve({
      ...pose,
      joints: [{ bone: "spine", flexion: null, abduction: 60, twist: null }],
    }),
  );
  const hingeLocal: LocalRates = declared(hinge);
  hingeLocal[AutoMovieEngineBoneIndex.spine] = { x: 0, y: 0, z: 3 };
  const moving: Rates = available(read(hinge, hingeLocal, still));
  const theta: number = Math.PI / 3;
  assert.ok(
    vclose(moving[AutoMovieEngineBoneIndex.spine]!.linear, zero, precision) &&
    vclose(moving[AutoMovieEngineBoneIndex.spine]!.angular, { x: 0, y: 0, z: 3 }, precision),
    "hinge pivot has zero origin velocity and the declared spin",
  );
  assert.ok(
    vclose(moving[AutoMovieEngineBoneIndex.chest]!.linear, { x: -15 * Math.sin(theta), y: 15 * Math.cos(theta), z: 0 }, precision) &&
    vclose(moving[AutoMovieEngineBoneIndex.chest]!.angular, { x: 0, y: 0, z: 3 }, precision),
    "hinge distal offset follows the independent circular derivative",
  );
  assert.ok(
    vclose(moving[AutoMovieEngineBoneIndex.hips]!.linear, zero, precision) &&
    vclose(moving[AutoMovieEngineBoneIndex.hips]!.angular, zero, precision),
    "the hinge does not turn its ancestor",
  );

  const quarter: IAutoMovieSkeleton = rig({
    x: 0,
    y: 0,
    z: Math.SQRT1_2,
    w: Math.SQRT1_2,
  });
  const quarterTopology: IAutoMovieSkeletonTopology =
    AutoMovieEngineKinematics.indexSkeletonTopology(quarter);
  const quarterBones: Bones = indexed(
    AutoMovieEngineKinematics.prepareResolvePose(
      quarter,
      undefined,
      undefined,
      quarterTopology,
    )(pose),
  );
  const bodyLocal: LocalRates = declared(quarterBones);
  bodyLocal[AutoMovieEngineBoneIndex.spine] = { x: 4, y: 0, z: 0 };
  const body: Rates = available(
    AutoMovieEngineKinematics.prepareResolveAutoMovieBoneRates(quarterTopology)(
      quarterBones,
      bodyLocal,
      still,
    ),
  );
  assert.ok(
    vclose(body[AutoMovieEngineBoneIndex.spine]!.angular, { x: 0, y: 4, z: 0 }, precision) &&
    vclose(body[AutoMovieEngineBoneIndex.chest]!.angular, { x: 0, y: 4, z: 0 }, precision) &&
    vclose(body[AutoMovieEngineBoneIndex.spine]!.linear, zero, precision),
    "rest Z90 maps local BODY X to common-frame Y",
  );

  const missingRate: LocalRates = [];
  missingRate.length = local.length;
  local.forEach((rate, index) => {
    if (index !== AutoMovieEngineBoneIndex.spine) missingRate[index] = rate;
  });
  const missingAncestor: Bones = [];
  missingAncestor.length = rest.length;
  rest.forEach((bone, index) => {
    if (index !== AutoMovieEngineBoneIndex.hips) missingAncestor[index] = bone;
  });
  const shorter: IAutoMovieSkeleton = {
    ...skeleton,
    bones: skeleton.bones.slice(0, 2),
  };
  assert.ok(
    read(rest, missingRate, still) === undefined,
    "an absent declared rate is unknown, not zero",
  );
  assert.ok(
    read(missingAncestor, local, still) === undefined,
    "a missing ancestor cannot provide a parent rate",
  );
  assert.ok(
    AutoMovieEngineKinematics.prepareResolveAutoMovieBoneRates(AutoMovieEngineKinematics.indexSkeletonTopology(shorter))(rest, local, still) === undefined,
    "a bone absent from this topology has no propagated rate",
  );

  const empty: Rates = available(read([], [], still));
  const rootOnly: Bones = [];
  rootOnly[AutoMovieEngineBoneIndex.hips] = rest[AutoMovieEngineBoneIndex.hips];
  const one: Rates = available(read(rootOnly, declared(rootOnly), still));
  assert.ok(
    empty.length === 0 &&
    one.filter((rate) => rate !== undefined).length === 1 &&
    vclose(one[AutoMovieEngineBoneIndex.hips]!.linear, zero, precision),
    "empty demand and an ancestor-complete single root are valid",
  );

  rigid[AutoMovieEngineBoneIndex.chest]!.linear.x = 999;
  rigid[AutoMovieEngineBoneIndex.spine]!.angular.z = 999;
  const again: Rates = available(read(turned, local, root));
  assert.ok(
    vclose(local[AutoMovieEngineBoneIndex.spine]!, zero, precision) &&
    vclose(again[AutoMovieEngineBoneIndex.chest]!.linear, { x: -17, y: -4, z: 1 }, precision) &&
    vclose(again[AutoMovieEngineBoneIndex.spine]!.angular, { x: 0, y: 0, z: 2 }, precision),
    "mutated outputs cannot change inputs or later reads",
  );
}

/**
 * Actual native FK records, with no alternate forward-kinematics
 * implementation.
 */
type Bones = (IAutoMovieResolvedBone | undefined)[];

/** Explicit moving-bone angular declarations, radians per second. */
type LocalRates = (IAutoMovieVector3 | undefined)[];

/** Common-frame origin linear and angular rates returned by the product. */
type Rates = (
  | AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
  | undefined
)[];

/**
 * Make one three-link kinematics fixture; authored scale is ignored by native
 * FK.
 */
function rig(
  middle: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 },
): IAutoMovieSkeleton {
  const entries: readonly [
    AutoMovieHumanoidBone,
    AutoMovieHumanoidBone | null,
    number,
  ][] = [
    ["hips", null, 2],
    ["spine", "hips", 3],
    ["chest", "spine", 5],
  ];
  return {
    id: "analytic-rigid-chain",
    bones: entries.map(
      ([bone, parent, x]: [
        AutoMovieHumanoidBone,
        AutoMovieHumanoidBone | null,
        number,
      ]): IAutoMovieBone => ({
        bone,
        parent,
        rest: {
          translation: { x, y: 0, z: 0 },
          rotation:
            bone === "spine" ? { ...middle } : { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 2, y: 3, z: 4 },
        },
        constraint: null,
      }),
    ),
  };
}

/**
 * Obtain every parent-first frame from the product; this adapter only indexes
 * outputs.
 */
function indexed(resolved: readonly IAutoMovieResolvedBone[]): Bones {
  const bones: Bones = [];
  for (const bone of resolved)
    bones[AutoMovieEngineBoneIndex[bone.bone]] = bone;
  return bones;
}

/**
 * Every fixed joint receives an explicit body-frame zero; absence remains
 * distinguishable.
 */
function declared(bones: IAutoMovieResolvedBones): LocalRates {
  return bones.map((bone) =>
    bone === undefined ? undefined : { x: 0, y: 0, z: 0 },
  );
}

/**
 * Fail at the analytical boundary rather than dereference an unavailable result
 * later.
 */
function available(rates: Rates | undefined): Rates {
  assert.ok(rates !== undefined, "declared native FK rates are available");
  if (rates === undefined) throw new Error("Expected complete native FK rates");
  return rates;
}
