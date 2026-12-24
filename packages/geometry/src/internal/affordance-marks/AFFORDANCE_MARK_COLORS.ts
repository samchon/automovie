import type { AutoMovieModelJointKind } from "@automovie/interface";

/**
 * The sRGB colour of the marks of each kind of joint, distinct where they are drawn
 * together, and of a `site`.
 */
export const AFFORDANCE_MARK_COLORS: Readonly<
  Record<AutoMovieModelJointKind | "site", number>
> = {
  site: 0x1a1a1a,
  hinge: 0xe377c2,
  slider: 0x7f7f7f,
  knob: 0xaec7e8,
  button: 0xffbb78,
  trigger: 0x98df8a,
  crank: 0xff9896,
  wheel: 0xc5b0d5,
  pedal: 0xc49c94,
};
