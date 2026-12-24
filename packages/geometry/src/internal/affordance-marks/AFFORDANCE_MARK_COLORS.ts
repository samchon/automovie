import type { AutoMovieAffordanceKind } from "@automovie/interface";

/**
 * The sRGB colour of each kind's marks, distinct where kinds are drawn together,
 * and of a `site` without a kind.
 */
export const AFFORDANCE_MARK_COLORS: Readonly<
  Record<AutoMovieAffordanceKind | "site", number>
> = {
  site: 0x1a1a1a,
  "stack-top": 0x1f77b4,
  handle: 0xd62728,
  socket: 0x9467bd,
  hook: 0x8c564b,
  seat: 0x2ca02c,
  surface: 0x17becf,
  bar: 0xff7f0e,
  ledge: 0xbcbd22,
  hinge: 0xe377c2,
  slider: 0x7f7f7f,
  knob: 0xaec7e8,
  button: 0xffbb78,
  trigger: 0x98df8a,
  crank: 0xff9896,
  wheel: 0xc5b0d5,
  pedal: 0xc49c94,
  stirrup: 0xf7b6d2,
  rein: 0xdbdb8d,
  aperture: 0x9edae5,
  "circular-aperture": 0x393b79,
  cavity: 0x637939,
};
