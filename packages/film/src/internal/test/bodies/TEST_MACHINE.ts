import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { createTestBody } from "./createTestBody";
import type { ITestBody } from "./ITestBody";
import { TEST_BODY_SLOTS } from "./TEST_BODY_SLOTS";

const FIXED: IAutoMovieJointConstraint = { flexion: null, abduction: null, twist: null };

const JOINTS: readonly (readonly [
  name: string, parent: string | null, x: number, y: number, z: number, constraint: IAutoMovieJointConstraint,
])[] = [
  ["carriage", null, 0, 0.5, 0, FIXED],
  ["wheel", "carriage", 0, -0.2, -0.8, { ...FIXED, flexion: { min: -180, max: 180 } }],
  ["boom", "carriage", 0, 1, 0, { ...FIXED, flexion: { min: -80, max: 20 } }],
  // @todo The rig has no joint that slides. Once a joint declares a coordinate
  // in metres, the slider gets its travel. Until then it is a stiff link.
  ["slider", "boom", 0, 0, 1, FIXED],
  ["hook", "slider", 0, 0, 0.5, FIXED],
];

/**
 * A lifting machine on one wheel, its boom level toward +Z.
 *
 * The hinge of the boom turns about X alone, from 80 degrees up to 20 degrees
 * down, so the hook moves on an arc 1.5 m around it and reaches no other place.
 */
export const TEST_MACHINE: ITestBody = createTestBody(
  "machine",
  JOINTS.map(([name, parent, x, y, z, constraint], index) => ({
    name, parent, at: [x, y, z], constraint, slot: TEST_BODY_SLOTS[index]!,
  })),
  [["carriage"], ["wheel"], ["boom", "slider", "hook"]],
);
