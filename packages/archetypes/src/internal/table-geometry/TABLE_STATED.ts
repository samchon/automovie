import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";

const MASS = {
  mass: "Weigh the assembled table without shipping materials.",
} as const;
const RUN = {
  ...MASS,
  length: "Measure the installed run of the top.",
} as const;

/** The sizes of each kind that only its author knows, and how to take them. */
export const TABLE_STATED: Readonly<
  Record<
    AutoMovieArchetypeTable.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeTable.Dimension, string>>>
  >
> = {
  dining: MASS,
  desk: RUN,
  counter: RUN,
  coffee: { ...MASS, height: "Measure the top above the floor." },
  bar: RUN,
  serviceCounter: MASS,
  workbench: MASS,
  pupilDesk: {},
  altar: MASS,
};
