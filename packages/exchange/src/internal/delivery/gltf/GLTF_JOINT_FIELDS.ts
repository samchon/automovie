import type {
  IAutoMovieBone,
  IAutoMovieHelperBone,
} from "@automovie/interface";

/**
 * What a glTF file does with each field of a joint.
 *
 * A `carried` field is in the file. An `applied` one has done its work before a pose
 * is written. A `driver` moves joints at play time, which the file cannot, so its
 * use is reported. A new field fails the type check until it is told here.
 */
export const GLTF_JOINT_FIELDS: {
  readonly [K in keyof IAutoMovieBone | keyof IAutoMovieHelperBone]:
    | "carried"
    | "applied"
    | "driver";
} = {
  bone: "carried",
  parent: "carried",
  rest: "carried",
  constraint: "applied",
  slide: "applied",
  axes: "applied",
  follow: "driver",
  segmentTwist: "driver",
  closure: "driver",
};
