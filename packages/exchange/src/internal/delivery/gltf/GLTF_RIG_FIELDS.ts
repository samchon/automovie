import type { IAutoMovieRig, IAutoMovieSkinRig } from "@automovie/interface";

/**
 * What a glTF file does with each field of a rig and of what stands beside it.
 *
 * A `carried` field is in the file. An `applied` one has done its work before a pose is
 * written. A `driver` moves links at play time, which the file cannot, so its use is reported.
 * An `aside` one tells solves and people about the body and moves nothing. A new field fails the
 * type check until it is told here.
 */
export const GLTF_RIG_FIELDS: {
  readonly [K in keyof IAutoMovieRig | Exclude<keyof IAutoMovieSkinRig, "rig">]-?:
    | "carried"
    | "applied"
    | "driver"
    | "aside";
} = {
  type: "aside",
  id: "aside",
  location: "aside",
  links: "carried",
  joints: "carried",
  root: "carried",
  channels: "applied",
  controls: "aside",
  readings: "applied",
  couplings: "driver",
  twists: "driver",
  floors: "driver",
  loose: "driver",
  shares: "aside",
  sites: "aside",
  restPairs: "aside",
  ends: "aside",
  carriers: "aside",
  symmetries: "aside",
  materials: "aside",
  relations: "aside",
  landmarks: "aside",
  sounds: "aside",
  habits: "aside",
};
