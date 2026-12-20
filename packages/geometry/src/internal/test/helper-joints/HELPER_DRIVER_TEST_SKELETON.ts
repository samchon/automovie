import type {
  IAutoMovieHelperBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/**
 * A synthetic hip and left arm, every bone at identity rest rotation on the
 * default axes, the arm's twist axis Y along the arm, with three helpers:
 * a twist joint a quarter down the upper arm, which spreads the arm's own
 * twist against the hips, one three quarters down the forearm, which takes up
 * the hand's and the forearm's own, both with their X axis along the arm, and
 * a corrective joint on
 * the arm that a pose-space driver turns, slides and scales over the arm's
 * swing. The ranges and examples are test inputs.
 */
export const HELPER_DRIVER_TEST_SKELETON: IAutoMovieSkeleton = {
  id: "helper-driver-test",
  bones: [
    {
      bone: "hips",
      parent: null,
      rest: { translation: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
      constraint: null,
    },
    {
      bone: "leftUpperArm",
      parent: "hips",
      rest: { translation: { x: 0.2, y: 0.4, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
      constraint: null,
    },
    {
      bone: "leftLowerArm",
      parent: "leftUpperArm",
      rest: { translation: { x: 0, y: 0.3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
      constraint: null,
    },
    {
      bone: "leftHand",
      parent: "leftLowerArm",
      rest: { translation: { x: 0, y: 0.2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
      constraint: null,
    },
  ],
  helpers: [
    {
      bone: "leftUpperArmTwist1",
      parent: "leftUpperArm",
      rest: { translation: { x: 0, y: 0.075, z: 0 }, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }, scale: { x: 1, y: 1, z: 1 } },
      constraint: { flexion: null, abduction: null, twist: null },
      segmentTwist: { parent: "hips", end: "leftLowerArm", fraction: 0.25 },
    },
    {
      bone: "leftLowerArmTwist4",
      parent: "leftLowerArm",
      rest: { translation: { x: 0, y: 0.15, z: 0 }, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }, scale: { x: 1, y: 1, z: 1 } },
      constraint: { flexion: null, abduction: null, twist: null },
      segmentTwist: { parent: "leftUpperArm", end: "leftHand", fraction: 0.75, carriesEnd: true },
    },
    {
      bone: "leftLowerArmTwist",
      parent: "leftUpperArm",
      rest: { translation: { x: 0, y: 0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
      constraint: { flexion: { min: -40, max: 40 }, abduction: null, twist: null },
      slide: { min: { x: -0.02, y: 0, z: 0 }, max: { x: 0.02, y: 0, z: 0 } },
    },
  ] satisfies IAutoMovieHelperBone[],
  drivers: [
    {
      name: "leftUpperArm.swing",
      source: "leftUpperArm",
      distance: "swing",
      kernel: "gaussian",
      radius: 60,
      normalize: false,
      threshold: 1e-6,
      poses: [
        { name: "rest", flexion: 0, abduction: 0, twist: 0, helpers: [] },
        {
          name: "abduction90",
          flexion: 0,
          abduction: 90,
          twist: 0,
          helpers: [
            {
              bone: "leftLowerArmTwist",
              flexion: 20,
              abduction: null,
              twist: null,
              translation: { x: 0.01, y: 0, z: 0 },
              scale: { x: 1.2, y: 1, z: 1 },
            },
          ],
        },
        {
          name: "flexion90",
          flexion: 90,
          abduction: 0,
          twist: 0,
          helpers: [
            {
              bone: "leftLowerArmTwist",
              flexion: -10,
              abduction: null,
              twist: null,
            },
          ],
        },
      ],
    },
  ],
};
