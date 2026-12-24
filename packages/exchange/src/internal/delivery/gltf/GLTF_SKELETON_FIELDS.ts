import type { IAutoMovieSkeleton } from "@automovie/interface";

/**
 * What a glTF file does with each field of a skeleton.
 *
 * A `carried` field is in the file. An `applied` one has done its work before a pose
 * is written. A `driver` moves joints at play time, which the file cannot, so its
 * use is reported. A new field fails the type check until it is told here.
 */
export const GLTF_SKELETON_FIELDS: {
  readonly [K in keyof Required<IAutoMovieSkeleton>]:
    | "carried"
    | "applied"
    | "driver";
} = {
  id: "carried",
  bones: "carried",
  sumLimits: "applied",
  follows: "applied",
  turns: "applied",
  helpers: "carried",
  drivers: "driver",
  floors: "driver",
};
