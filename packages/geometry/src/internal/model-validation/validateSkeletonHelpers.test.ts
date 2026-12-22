import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperDriver,
  IAutoMovieHelperFloor,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { HELPER_DRIVER_TEST_SKELETON } from "../test/helper-joints/HELPER_DRIVER_TEST_SKELETON";
import { HELPER_TEST_SKELETON } from "../test/helper-joints/HELPER_TEST_SKELETON";

import { validateSkeletonHelpers } from "./validateSkeletonHelpers";

const HELPERS: readonly IAutoMovieHelperBone[] = HELPER_TEST_SKELETON.helpers!;

function paths(helpers: readonly IAutoMovieHelperBone[]): string[] {
  const out = new AutoMovieGeometryViolationCollector();
  const skeleton: IAutoMovieSkeleton = { ...HELPER_TEST_SKELETON, helpers: [...helpers] };
  validateSkeletonHelpers(skeleton, "$skeleton", out);
  return out.items.map((item) => item.path);
}

function edit(index: number, change: Partial<IAutoMovieHelperBone>): IAutoMovieHelperBone[] {
  return HELPERS.map((helper, i) => (i === index ? { ...helper, ...change } : helper));
}

describe("validateSkeletonHelpers", (): void => {
  test("admits helpers chained from bones and earlier helpers", (): void => {
    assert.deepEqual(paths(HELPERS), []);
  });

  test("refuses a name that collides with a bone or repeats", (): void => {
    assert.deepEqual(paths(edit(0, { bone: "head" as AutoMovieSkinJoint as AutoMovieSkinHelperBone })), ["$skeleton.helpers[0].bone"]);
    assert.deepEqual(paths(edit(1, { bone: "leftUpperLid" })), ["$skeleton.helpers[1].bone", "$skeleton.helpers[2].parent"]);
  });

  test("refuses a parent declared after the helper or nowhere", (): void => {
    assert.deepEqual(paths([HELPERS[2]!, HELPERS[1]!]), ["$skeleton.helpers[0].parent"]);
    assert.deepEqual(paths(edit(0, { parent: "chest" })), ["$skeleton.helpers[0].parent"]);
  });

  test("refuses an inverted angle range, an inverted slide and an unknown follow source", (): void => {
    assert.deepEqual(paths(edit(0, { constraint: { flexion: { min: 50, max: -30 }, abduction: null, twist: null } })), ["$skeleton.helpers[0].constraint.flexion"]);
    assert.deepEqual(paths(edit(1, { slide: { min: { x: 0, y: 0, z: 0.01 }, max: { x: 0, y: 0, z: 0.02 } } })), ["$skeleton.helpers[1].slide.min.z"]);
    assert.deepEqual(paths(edit(0, { follow: { source: "rightEye", terms: [] } })), ["$skeleton.helpers[0].follow.source"]);
  });

  test("admits a closure against another helper and refuses one against itself, a closing opposite or a non-positive contact", (): void => {
    assert.deepEqual(paths(edit(0, { closure: { opposite: "tongueTip", axis: "flexion", contact: 40 } })), []);
    assert.deepEqual(paths(edit(0, { closure: { opposite: "leftUpperLid", axis: "flexion", contact: 40 } })), ["$skeleton.helpers[0].closure.opposite"]);
    assert.deepEqual(paths(edit(0, { closure: { opposite: "leftLowerLid", axis: "flexion", contact: 40 } })), ["$skeleton.helpers[0].closure.opposite"]);
    assert.deepEqual(paths(edit(0, { closure: { opposite: "tongueTip", axis: "flexion", contact: 0 } })), ["$skeleton.helpers[0].closure.contact"]);
    const both: IAutoMovieHelperBone[] = edit(0, { closure: { opposite: "tongueTip", axis: "flexion", contact: 40 } }).map((helper) =>
      helper.bone === "tongueTip" ? { ...helper, closure: { opposite: "leftUpperLid", axis: "flexion", contact: 40 } } : helper,
    );
    assert.deepEqual(paths(both), ["$skeleton.helpers[0].closure.opposite", "$skeleton.helpers[2].closure.opposite"]);
  });
});

describe("validateSkeletonHelpers with floors", (): void => {
  const floor: IAutoMovieHelperFloor = {
    normal: { x: 0, y: 1, z: 0 },
    offset: -0.01,
    chain: [{ bone: "tongueRoot", clearance: 0.01 }, { bone: "tongueTip", clearance: 0 }],
    end: { position: { x: 0, y: 0, z: 0.09 }, clearance: 0 },
    points: [{ position: { x: 0, y: -0.01, z: 0.07 }, joints: ["jaw", "tongueTip"], weights: [0.25, 0.75] }],
  };
  function floorPaths(change: Partial<IAutoMovieHelperFloor>): string[] {
    const out = new AutoMovieGeometryViolationCollector();
    validateSkeletonHelpers({ ...HELPER_TEST_SKELETON, floors: [{ ...floor, ...change }] }, "$skeleton", out);
    return out.items.map((item) => item.path);
  }

  test("admits a chain of helpers over the joint that carries the plane", (): void => {
    assert.deepEqual(floorPaths({}), []);
  });

  test("refuses a plane without a direction, a negative clearance and an empty chain", (): void => {
    assert.deepEqual(floorPaths({ normal: { x: 0, y: 0, z: 0 } }), ["$skeleton.floors[0].normal"]);
    assert.deepEqual(floorPaths({ end: { ...floor.end, clearance: -1 } }), ["$skeleton.floors[0].end.clearance"]);
    assert.deepEqual(floorPaths({ chain: [{ bone: "tongueRoot", clearance: -1 }] }), ["$skeleton.floors[0].chain[0].clearance"]);
    assert.deepEqual(floorPaths({ chain: [] }), ["$skeleton.floors[0].chain"]);
  });

  test("refuses a relief or a ceiling without a direction, a step or full rows", (): void => {
    const relief: IAutoMovieHelperFloor.IRelief = {
      corner: { x: 0, y: 0, z: 0 }, along: { x: 1, y: 0, z: 0 }, step: 0.01, columns: 2, heights: [0, 0, 0, 0],
    };
    const ceiling: IAutoMovieHelperFloor.ICeiling = { normal: { x: 0, y: -1, z: 0 }, offset: 0, relief };
    assert.deepEqual(floorPaths({ relief, ceiling }), []);
    assert.deepEqual(floorPaths({ ceiling: { ...ceiling, normal: { x: 0, y: 0, z: 0 }, relief: undefined } }), ["$skeleton.floors[0].ceiling.normal"]);
    for (const [change, field] of [
      [{ along: { x: 0, y: 2, z: 0 } }, "along"], [{ step: 0 }, "step"],
      [{ columns: 1 }, "heights"], [{ heights: [0, 0] as number[] }, "heights"], [{ heights: [0, 0, 0, 0, 0] as number[] }, "heights"],
    ] as const) {
      assert.deepEqual(floorPaths({ relief: { ...relief, ...change } }), [`$skeleton.floors[0].relief.${field}`]);
      assert.deepEqual(floorPaths({ ceiling: { ...ceiling, relief: { ...relief, ...change } } }), [`$skeleton.floors[0].ceiling.relief.${field}`]);
    }
  });

  test("refuses a chain that skips to a helper the last one does not carry", (): void => {
    assert.deepEqual(
      floorPaths({ chain: [floor.chain[0]!, { bone: "leftUpperLid", clearance: 0 }] }),
      ["$skeleton.floors[0].chain[1].bone"],
    );
    assert.deepEqual(
      floorPaths({ chain: [floor.chain[0]!, { bone: "tongueBody", clearance: 0 }] }),
      ["$skeleton.floors[0].chain[1].bone"],
    );
  });

  test("refuses a point on a joint off the chain or without one weight for each joint", (): void => {
    const point: IAutoMovieHelperFloor.IPoint = floor.points[0]!;
    assert.deepEqual(floorPaths({ points: [{ ...point, joints: ["head", "tongueTip"] }] }), ["$skeleton.floors[0].points[0].joints[0]"]);
    for (const weights of [[1], [-0.5, 1.5], [0, 0]])
      assert.deepEqual(floorPaths({ points: [{ ...point, weights }] }), ["$skeleton.floors[0].points[0].weights"]);
  });
});

describe("validateSkeletonHelpers with drivers and segment-twist helpers", (): void => {
  function driverPaths(change: (skeleton: IAutoMovieSkeleton) => IAutoMovieSkeleton): string[] {
    const out = new AutoMovieGeometryViolationCollector();
    validateSkeletonHelpers(change(HELPER_DRIVER_TEST_SKELETON), "$skeleton", out);
    return out.items.map((item) => item.path);
  }
  const driver: IAutoMovieHelperDriver = HELPER_DRIVER_TEST_SKELETON.drivers![0]!;
  function withDriver(change: Partial<IAutoMovieHelperDriver>): (skeleton: IAutoMovieSkeleton) => IAutoMovieSkeleton {
    return (skeleton: IAutoMovieSkeleton): IAutoMovieSkeleton => ({ ...skeleton, drivers: [{ ...driver, ...change }] });
  }

  test("admits a driver and segment-twist helpers", (): void => {
    assert.deepEqual(driverPaths((s) => s), []);
  });

  test("checks the driver axis and projects its examples on that axis", (): void => {
    for (const value of [Number.MAX_VALUE, Number.MIN_VALUE])
      assert.deepEqual(
        driverPaths(withDriver({
          distance: { type: "swing", axis: { x: 0, y: value, z: 0 } },
        })),
        [],
      );
    assert.deepEqual(
      driverPaths(withDriver({
        distance: { type: "twist", axis: { x: 0, y: 0, z: 0 } },
      })),
      ["$skeleton.drivers[0].distance.axis"],
    );
    assert.deepEqual(
      driverPaths(withDriver({
        distance: { type: "swing", axis: { x: 1, y: 0, z: 0 } },
      })),
      ["$skeleton.drivers[0].poses"],
    );
    assert.deepEqual(
      driverPaths(withDriver({
        distance: { type: "swing", axis: { x: 0, y: -2, z: 0 } },
      })),
      [],
    );
  });

  test("refuses a segment whose ends are no bones, a fraction outside [0, 1] and a helper for its parent", (): void => {
    assert.deepEqual(
      driverPaths((s) => ({
        ...s,
        helpers: s.helpers!.map((h, i) =>
          i === 0
            ? { ...h, segmentTwist: { parent: "rightUpperArm", end: "rightHand", fraction: 1.5 } }
            : i === 1
              ? { ...h, parent: s.helpers![0]!.bone, segmentTwist: { ...h.segmentTwist!, parent: null, carriesEnd: true } }
              : h,
        ),
      })),
      [
        "$skeleton.helpers[0].segmentTwist.parent",
        "$skeleton.helpers[0].segmentTwist.end",
        "$skeleton.helpers[0].segmentTwist.fraction",
        "$skeleton.helpers[1].parent",
        "$skeleton.helpers[1].segmentTwist.parent",
      ],
    );
  });

  test("refuses a repeated driver, an unknown source, a bad radius or threshold and too few examples", (): void => {
    assert.deepEqual(
      driverPaths((s) => ({ ...s, drivers: [driver, driver] })),
      ["$skeleton.drivers[1].name"],
    );
    assert.deepEqual(driverPaths(withDriver({ source: "rightUpperArm" })), ["$skeleton.drivers[0].source"]);
    assert.deepEqual(driverPaths(withDriver({ radius: 0, threshold: 1 })), ["$skeleton.drivers[0].radius", "$skeleton.drivers[0].threshold"]);
    assert.deepEqual(driverPaths(withDriver({ poses: [driver.poses[0]!] })), ["$skeleton.drivers[0].poses"]);
  });

  test("refuses examples that are not distinct rotations or name unknown helpers and bad scales", (): void => {
    assert.deepEqual(
      driverPaths(withDriver({ poses: [driver.poses[0]!, { ...driver.poses[0]!, name: "twisted", twist: 30 }] })),
      ["$skeleton.drivers[0].poses"],
    );
    assert.deepEqual(
      driverPaths(
        withDriver({
          poses: [
            driver.poses[0]!,
            {
              ...driver.poses[1]!,
              helpers: [
                { bone: "tongueTip", flexion: 10, abduction: null, twist: null },
                { bone: "leftLowerArmTwist", flexion: 10, abduction: null, twist: null, scale: { x: 0, y: 1, z: 1 } },
              ],
            },
          ],
        }),
      ),
      ["$skeleton.drivers[0].poses[1].helpers[0].bone", "$skeleton.drivers[0].poses[1].helpers[1].scale.x"],
    );
  });
});
