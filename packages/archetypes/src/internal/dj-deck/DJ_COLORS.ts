import type { AutoMovieArchetypeDjDeck } from "../../models/music/AutoMovieArchetypeDjDeck";

/** Authored colors of a deck; none was matched to a product. */
export const DJ_COLORS: Readonly<
  Record<AutoMovieArchetypeDjDeck.Colored, string>
> = {
  foot: "#0f0f11",
  console: "#1c1d21",
  deck: "#26282d",
  spindle: "#55595f",
  platter: "#2e3036",
  rim: "#8a8f96",
  mark: "#f4f4f2",
  knob: "#3a3d44",
  stem: "#8a8f96",
  fader: "#c9ccd0",
  faderMark: "#111114",
  cue: "#e27a2c",
};
