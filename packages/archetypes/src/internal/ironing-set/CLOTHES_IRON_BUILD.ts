import type { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";

/** The making of an iron. All of it is authored: none was measured. */
export const CLOTHES_IRON_BUILD: AutoMovieArchetypeIroningSet.IIronBuild = {
  plan: [
    { across: 1, along: 0 },
    { across: 1, along: 0.45 },
    { across: 0.86, along: 0.65 },
    { across: 0.6, along: 0.82 },
    { across: 0.28, along: 0.94 },
  ],
  back: 0.46,
  foot: { wide: 0.94, long: 0.93 },
  waist: { up: 0.45, wide: 0.88, long: 0.88 },
  top: { wide: 0.62, long: 0.73 },
  heel: { crown: 0.25, deep: 0.05 },
  bar: { front: 0.08, foot: 0.17, bend: 0.6 },
  button: 2,
  dial: 0.25,
  mark: { wide: 0.08, high: 0.03, long: 0.4 },
  paint: {
    shell: "#3b7ab8",
    sole: "#c3c7cc",
    grip: "#24272c",
    button: "#e05a3a",
    dial: "#e8e8ea",
    mark: "#c0392b",
  },
};
