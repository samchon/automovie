import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";

/** The parts of each table that has a name. */
export const TABLE_FORMS: Readonly<
  Record<AutoMovieArchetypeTable.Kind, Readonly<AutoMovieArchetypeTable.IForm>>
> = {
  dining: { name: "dining table", support: "legs" },
  desk: { name: "desk", support: "legs" },
  counter: { name: "counter", support: "base" },
  coffee: { name: "coffee table", support: "legs" },
  bar: { name: "bar counter", support: "base" },
  serviceCounter: { name: "service counter", support: "base" },
  workbench: { name: "workbench", support: "legs" },
  pupilDesk: { name: "pupil desk", support: "legs" },
  altar: { name: "altar", support: "pedestals" },
};
