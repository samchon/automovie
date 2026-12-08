import type {
  IAutoMovieJointConstraint,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieSkeleton,
} from "@automovie/interface";


function range(max: number): IAutoMovieJointConstraint {
  return {
    flexion: { min: -max, max },
    abduction: { min: -180, max: 180 },
    twist: { min: -180, max: 180 },
  };
}

function createRetargetValidationSkeleton(
  id: string,
  flexionMax: number,
): IAutoMovieSkeleton {
  return {
    id,
    bones: [
      {
        bone: "hips",
        parent: null,
        rest: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        constraint: null,
      },
      {
        bone: "leftUpperArm",
        parent: "hips",
        rest: {
          translation: { x: 0, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        constraint: range(flexionMax),
      },
    ],
  };
}

function createRetargetValidationMotion(
  flexion: number,
  times: number[] = [0, 1],
): IAutoMovieMotion {
  return {
    id: "source-motion",
    skeleton: "source-rig",
    duration: 1,
    loop: "none",
    keyframes: times.map(
      (time: number): IAutoMovieKeyframe => ({
        time,
        pose: {
          skeleton: "source-rig",
          root: null,
          joints: [{ bone: "leftUpperArm", flexion, abduction: 0, twist: 0 }],
        },
        expression: null,
        easing: "linear",
        bezier: null,
      }),
    ),
    gaitCycle: null,
  };
}

/** Build fresh test rigs and clips with an authored left arm limit. */
export const retargetValidationFixture = {
  skeleton: createRetargetValidationSkeleton,
  motion: createRetargetValidationMotion,
};
