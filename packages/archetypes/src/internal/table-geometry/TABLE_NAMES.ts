import type { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";

/**
 * The readable name of each kind.
 */
export const TABLE_NAMES: Readonly<Record<AutoMovieArchetypeTable.Kind, string>> = {
  dining: "dining table",
  desk: "desk",
  counter: "counter",
  coffee: "coffee table",
  bar: "bar counter",
  serviceCounter: "service counter",
  workbench: "workbench",
  pupilDesk: "pupil desk",
  altar: "altar",
};
