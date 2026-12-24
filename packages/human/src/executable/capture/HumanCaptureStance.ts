import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * How a body stands, whatever person it is.
 *
 * A row gives the flexion, abduction and twist of a joint as shares of the
 * person's own range: 1 is the upper end, -1 the lower end and 0 clinical zero. An
 * absent or `null` axis stays at rest, and an open girdle follows its arm. A limb
 * without a side stands so on both sides.
 */
export type HumanCaptureStance = Readonly<Partial<Record<
  AutoMovieHumanoidBone | HumanCaptureLimb,
  readonly [flexion: number | null, abduction?: number | null, twist?: number | null]
>>>;

/** A bone that a body has on both sides, without its side. */
export type HumanCaptureLimb = AutoMovieHumanoidBone extends infer Bone
  ? Bone extends `right${infer Limb}` ? Limb : never
  : never;
