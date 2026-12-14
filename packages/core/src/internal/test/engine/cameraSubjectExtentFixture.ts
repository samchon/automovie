import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";


const CAMERA_SUBJECT_HEIGHT: number = 1.72;

function createCameraSubjectTransform(y: number): IAutoMovieTransform {
  return {
    translation: { x: 0, y, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

/**
 * A rig with its highest joint at 0.92 of the declared height and lowest at
 * 0.24, with no foot or head-top joints.
 */
function createCameraSubjectSkeleton(): IAutoMovieSkeleton {
  return {
    id: "probe-rig",
    bones: [
      {
        bone: "hips",
        parent: null,
        rest: createCameraSubjectTransform(CAMERA_SUBJECT_HEIGHT * 0.5),
        constraint: null,
      },
      {
        bone: "spine",
        parent: "hips",
        rest: createCameraSubjectTransform(CAMERA_SUBJECT_HEIGHT * 0.18),
        constraint: null,
      },
      {
        bone: "head",
        parent: "spine",
        rest: createCameraSubjectTransform(CAMERA_SUBJECT_HEIGHT * 0.24),
        constraint: null,
      },
      {
        bone: "leftUpperLeg",
        parent: "hips",
        rest: createCameraSubjectTransform(-CAMERA_SUBJECT_HEIGHT * 0.04),
        constraint: null,
      },
      {
        bone: "leftLowerLeg",
        parent: "leftUpperLeg",
        rest: createCameraSubjectTransform(-CAMERA_SUBJECT_HEIGHT * 0.22),
        constraint: null,
      },
    ],
  };
}

function createCameraSubjectModelPart(
  id: string,
  attachedBone: IAutoMovieModelPart["attachedBone"],
  shape: Extract<
    IAutoMovieModelPart["geometry"],
    { type: "primitive" }
  >["shape"],
  y: number,
): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape },
    material: "body",
    attachedBone,
    transform: createCameraSubjectTransform(y),
  };
}

/**
 * A figure that reaches the ground under its lowest joint and past its highest:
 * legs hanging below `leftLowerLeg` and a head sphere above the head joint, so
 * the drawn extent runs from 0 to the declared subject height.
 */
function createCameraSubjectModel(): IAutoMovieModel {
  return {
    id: "probe-model",
    name: null,
    origin: "generated",
    parts: [
      // Legs: a box centred so its bottom lands on the ground under the knee.
      createCameraSubjectModelPart(
        "legs",
        "leftLowerLeg",
        {
          type: "box",
          width: 0.2,
          height: CAMERA_SUBJECT_HEIGHT * 0.24,
          depth: 0.2,
        },
        -CAMERA_SUBJECT_HEIGHT * 0.12,
      ),
      // Head: a sphere above the head joint with its crown at the subject height.
      createCameraSubjectModelPart(
        "head",
        "head",
        { type: "sphere", radius: CAMERA_SUBJECT_HEIGHT * 0.04 },
        CAMERA_SUBJECT_HEIGHT * 0.04,
      ),
    ],
    skeleton: createCameraSubjectSkeleton(),
    body: null,
    materials: [],
    asset: null,
  };
}

/** Share the authored model and rig across subject-extent scenarios. */
export const cameraSubjectExtentFixture = {
  height: CAMERA_SUBJECT_HEIGHT,
  model: createCameraSubjectModel,
  part: createCameraSubjectModelPart,
  skeleton: createCameraSubjectSkeleton,
  transform: createCameraSubjectTransform,
};
