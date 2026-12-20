import { AutoMovieGeometryHumanoidRings } from "@automovie/geometry";
import {
  AutoMovieCoreHumanoidSurfaceRays,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieBodyMeasure,
  IAutoMovieBone,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanoidSurfaces,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { M_AVERAGE } from "../../internal/test/people/M_AVERAGE";
import { AutoMovieHumanCanonicalBody } from "./AutoMovieHumanCanonicalBody";

interface IRig {
  skeleton: IAutoMovieSkeleton;
  profile: IAutoMoviePhysicalProfile;
}

// A rigid shift of the whole body, metres: horizontal for the rig and its colliders, any direction for display bones.
const OFFSET: IAutoMovieVector3 = { x: 0.5, y: 0, z: -0.3 };
const LIFTED: IAutoMovieVector3 = { x: 0.5, y: 0.25, z: -0.3 };

const BODY: IAutoMovieHumanCanonicalBody.IBody =
  AutoMovieHumanCanonicalBody.prepare(M_AVERAGE.params, {
    mass: M_AVERAGE.mass,
    id: "m-average",
  });
const RIG: IRig = { skeleton: BODY.skeleton, profile: BODY.profile };
const MOVED: IRig = shifted(RIG);

function plus(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

/** The rig with its root bone and every collider's neutral position moved by OFFSET. */
function shifted({ skeleton, profile }: IRig): IRig {
  return {
    skeleton: {
      ...skeleton,
      bones: skeleton.bones.map(
        (bone: IAutoMovieBone): IAutoMovieBone =>
          bone.parent === null
            ? {
                ...bone,
                rest: {
                  ...bone.rest,
                  translation: plus(bone.rest.translation, OFFSET),
                },
              }
            : bone,
      ),
    },
    profile: {
      ...profile,
      segments: profile.segments.map(
        (segment: IAutoMoviePhysicalSegment): IAutoMoviePhysicalSegment => ({
          ...segment,
          neutral: {
            ...segment.neutral,
            position: plus(segment.neutral.position, OFFSET),
          },
        }),
      ),
    },
  };
}

function close(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  label: string,
): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(
      Math.abs(actual[axis] - expected[axis]) <= 1e-9,
      `${label}.${axis}: received ${actual[axis]}, expected ${expected[axis]}`,
    );
}

function unit(vector: IAutoMovieVector3, label: string): void {
  assert.ok(
    Math.abs(Math.hypot(vector.x, vector.y, vector.z) - 1) <= 1e-9,
    label,
  );
}

describe("AutoMovieHumanCanonicalProfile read by the engine's humanoid kinematics", () => {
  test("measures the same body after a horizontal shift and orders its heights from the ankle to the crown", () => {
    const measure: IAutoMovieBodyMeasure =
      AutoMovieCoreKinematics.measureAutoMovieHumanoidBody(
        RIG.skeleton,
        RIG.profile,
      );
    const again: IAutoMovieBodyMeasure =
      AutoMovieCoreKinematics.measureAutoMovieHumanoidBody(
        MOVED.skeleton,
        MOVED.profile,
      );
    for (const key of Object.keys(measure) as (keyof IAutoMovieBodyMeasure)[])
      assert.ok(
        Math.abs(again[key] - measure[key]) <= 1e-9,
        `${key}: received ${again[key]}, expected ${measure[key]}`,
      );
    const heights: number[] = [
      measure.ankleHeight,
      measure.hipHeight,
      measure.chestHeight,
      measure.shoulderHeight,
      measure.eyeHeight,
      measure.stature,
    ];
    for (let i: number = 1; i < heights.length; ++i)
      assert.ok(heights[i - 1]! < heights[i]!, `height ${i}`);
  });

  test("measures and surfaces together as separately, reading each segment's shapes once fewer", () => {
    // Count every read of a segment's shapes through a getter on a copy of the profile.
    function counted(): { profile: IAutoMoviePhysicalProfile; reads: () => number } {
      let reads: number = 0;
      const segments: IAutoMoviePhysicalSegment[] = RIG.profile.segments.map(
        (segment: IAutoMoviePhysicalSegment): IAutoMoviePhysicalSegment => {
          const clone: IAutoMoviePhysicalSegment = { ...segment };
          Object.defineProperty(clone, "shapes", {
            enumerable: true,
            get(): IAutoMoviePhysicalSegment["shapes"] {
              reads += 1;
              return segment.shapes;
            },
          });
          return clone;
        },
      );
      return { profile: { ...RIG.profile, segments }, reads: () => reads };
    }
    const together = counted();
    const combined = AutoMovieCoreKinematics.measureAutoMovieHumanoidBodyWithSurfaces(
      RIG.skeleton,
      together.profile,
    );
    const apart = counted();
    const separate = {
      measure: AutoMovieCoreKinematics.measureAutoMovieHumanoidBody(
        RIG.skeleton,
        apart.profile,
      ),
      surfaces: AutoMovieCoreKinematics.resolveAutoMovieHumanoidSurfaces(
        RIG.skeleton,
        apart.profile,
      ),
    };
    assert.deepEqual(combined, separate);
    // The combined call prepares the neutral bounds once for both readers.
    assert.equal(
      together.reads(),
      apart.reads() - RIG.profile.segments.length,
    );
  });

  test("places every region and socket in bone-local frames a horizontal shift leaves alone, each region with a unit normal", () => {
    const surfaces: IAutoMovieHumanoidSurfaces.ISurfaces =
      AutoMovieCoreKinematics.resolveAutoMovieHumanoidSurfaces(
        RIG.skeleton,
        RIG.profile,
      );
    const again: IAutoMovieHumanoidSurfaces.ISurfaces =
      AutoMovieCoreKinematics.resolveAutoMovieHumanoidSurfaces(
        MOVED.skeleton,
        MOVED.profile,
      );
    for (const [name, frame] of Object.entries(surfaces.regions) as [
      AutoMovieHumanoidRegion,
      IAutoMovieHumanoidSurfaces.IFrame,
    ][]) {
      unit(frame.normal, name);
      assert.equal(again.regions[name].bone, frame.bone, name);
      close(again.regions[name].point, frame.point, name);
      close(again.regions[name].normal, frame.normal, name);
    }
    for (const [name, frame] of Object.entries(surfaces.sockets) as [
      AutoMovieHumanoidSocket,
      IAutoMovieHumanoidSurfaces.IFrame,
    ][])
      close(again.sockets[name].point, frame.point, name);
  });

  test("carries the ray tools' bones, bounds and collider exits with a horizontal shift and keeps bone-local frames", () => {
    const rays: AutoMovieCoreHumanoidSurfaceRays.ITools =
      AutoMovieCoreHumanoidSurfaceRays.prepareTools(RIG.skeleton, RIG.profile);
    const moved: AutoMovieCoreHumanoidSurfaceRays.ITools =
      AutoMovieCoreHumanoidSurfaceRays.prepareTools(
        MOVED.skeleton,
        MOVED.profile,
      );
    const ahead: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    for (const bone of [
      "hips",
      "chest",
      "head",
      "leftUpperArm",
      "rightLowerLeg",
    ] as AutoMovieHumanoidBone[]) {
      close(moved.at(bone).worldPosition, plus(rays.at(bone).worldPosition, OFFSET), bone);
      close(moved.bounds(bone).min, plus(rays.bounds(bone).min, OFFSET), bone);
      // A ray from the joint leaves the bone's colliders at the same surface after the shift.
      const origin: IAutoMovieVector3 = rays.at(bone).worldPosition;
      const hit = rays.surface(bone, origin, ahead);
      unit(hit.normal, bone);
      close(moved.surface(bone, plus(origin, OFFSET), ahead).point, plus(hit.point, OFFSET), bone);
    }
    const hit = rays.surface("head", rays.at("head").worldPosition, { x: 0, y: 1, z: 0 });
    const local = rays.local("head", hit.point, hit.normal);
    const again = moved.local("head", plus(hit.point, OFFSET), hit.normal);
    assert.equal(local.bone, "head");
    close(again.point, local.point, "head");
    close(again.normal, local.normal, "head");
  });

  test("offsets a rayed region on its tangent plane in its bone's frame and refuses a region no ray places", () => {
    for (const region of ["forehead", "sternum", "chestLeft", "kneeRight"] as const) {
      const here = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfaceOffset(
        RIG.skeleton,
        RIG.profile,
        region,
      );
      const there = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfaceOffset(
        MOVED.skeleton,
        MOVED.profile,
        region,
      );
      for (const tangent of [
        { up: 0, out: 0 },
        { up: 0.02, out: -0.01 },
      ]) {
        const a = here(tangent);
        const b = there(tangent);
        assert.equal(b.bone, a.bone, region);
        close(b.point, a.point, region);
        close(b.normal, a.normal, region);
        unit(a.normal, region);
      }
    }
    const sternum = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfaceOffset(
      RIG.skeleton,
      RIG.profile,
      "sternum",
    );
    const centre: IAutoMovieVector3 = sternum({ up: 0, out: 0 }).point;
    const raised: IAutoMovieVector3 = sternum({ up: 0.03, out: 0 }).point;
    assert.ok(Math.hypot(raised.x - centre.x, raised.y - centre.y, raised.z - centre.z) > 0.01);
    assert.throws(
      () =>
        AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfaceOffset(
          RIG.skeleton,
          RIG.profile,
          "palmLeft",
        ),
      /The region palmLeft is not placed by a ray/,
    );
  });

  test("builds display ring modules of rings across nonzero axes that a rigid shift carries, and refuses a body missing a bone", () => {
    const bones: readonly IAutoMovieResolveHumanoidRingModules.IBone[] =
      AutoMovieHumanCanonicalBody.display(BODY).bones;
    const modules = AutoMovieGeometryHumanoidRings.resolve(bones);
    assert.ok(modules.length > 0);
    for (const module of modules) {
      const axis: number = Math.hypot(module.axis.x, module.axis.y, module.axis.z);
      assert.ok(axis > 0, module.bone);
      for (const [index, ring] of module.rings.entries()) {
        assert.ok(ring.depth > 0 && ring.breadth > 0 && ring.points.length > 0, module.bone);
        // The crown's first ring is its cap, not a cross-section.
        if (module.bone === "head" && index === 0) continue;
        for (const point of ring.points) {
          const along: number =
            ((point.x - ring.centre.x) * module.axis.x +
              (point.y - ring.centre.y) * module.axis.y +
              (point.z - ring.centre.z) * module.axis.z) /
            axis;
          assert.ok(Math.abs(along) <= 1e-9, `${module.bone}.rings[${index}]`);
        }
      }
    }

    const move = (t: readonly [number, number, number]): [number, number, number] => [
      t[0] + LIFTED.x,
      t[1] + LIFTED.y,
      t[2] + LIFTED.z,
    ];
    const shiftedModules = AutoMovieGeometryHumanoidRings.resolve(
      bones.map(
        (bone: IAutoMovieResolveHumanoidRingModules.IBone): IAutoMovieResolveHumanoidRingModules.IBone => ({
          ...bone,
          position: move(bone.position),
          tip: bone.tip === null ? null : move(bone.tip),
          ...(bone.heel === undefined ? {} : { heel: move(bone.heel) }),
          ...(bone.heelMiddle === undefined ? {} : { heelMiddle: move(bone.heelMiddle) }),
          ...(bone.ballMiddle === undefined ? {} : { ballMiddle: move(bone.ballMiddle) }),
        }),
      ),
    );
    assert.deepEqual(
      shiftedModules.map((module) => module.bone),
      modules.map((module) => module.bone),
    );
    // Directions stay; points move with the shift.
    for (const [i, module] of modules.entries()) {
      const again = shiftedModules[i]!;
      close(again.axis, module.axis, `${module.bone}.axis`);
      if (module.breadth !== null) close(again.breadth!, module.breadth, `${module.bone}.breadth`);
      if (module.pole !== null) close(again.pole!, plus(module.pole, LIFTED), `${module.bone}.pole`);
      for (const [r, ring] of module.rings.entries()) {
        close(again.rings[r]!.centre, plus(ring.centre, LIFTED), `${module.bone}.rings[${r}]`);
        for (const [p, point] of ring.points.entries())
          close(again.rings[r]!.points[p]!, plus(point, LIFTED), `${module.bone}.rings[${r}].points[${p}]`);
      }
    }

    assert.throws(
      () => AutoMovieGeometryHumanoidRings.resolve([]),
      /Missing ring module skeleton bone/,
    );
  });
});
