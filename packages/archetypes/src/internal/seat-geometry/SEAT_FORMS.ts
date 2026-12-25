import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";

/** A single wooden seat on legs, with nothing over or beside its pan. */
const PLAIN = {
  pan: "square",
  base: "legs",
  back: "none",
  arms: "none",
  footrest: false,
  upholstered: false,
  shared: false,
} as const;

/** The parts of each seat that has a name. */
export const SEAT_FORMS: Readonly<
  Record<AutoMovieArchetypeSeat.Kind, AutoMovieArchetypeSeat.IForm>
> = {
  dining: { ...PLAIN, name: "dining chair", back: "fixed" },
  office: {
    ...PLAIN,
    name: "office chair",
    base: "column",
    spokes: 5,
    back: "reclining",
    arms: "posts",
  },
  armchair: {
    ...PLAIN,
    name: "armchair",
    back: "fixed",
    arms: "panels",
    upholstered: true,
  },
  stool: { ...PLAIN, name: "stool", pan: "round" },
  barStool: { ...PLAIN, name: "bar stool", pan: "round", footrest: true },
  bench: { ...PLAIN, name: "bench", back: "fixed", shared: true },
  backlessBench: { ...PLAIN, name: "backless bench", shared: true },
  sofa: {
    ...PLAIN,
    name: "sofa",
    base: "plinth",
    back: "fixed",
    arms: "panels",
    upholstered: true,
    shared: true,
  },
};
