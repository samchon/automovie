import type { IModelTables } from "./IModelTables";

/** The products that lie in the record of a model as they are. */
export const MODEL_TABLES: readonly (keyof IModelTables)[] = [
  "features",
  "joints",
  "solids",
  "contacts",
  "sites",
  "affordances",
  "convexCells",
  "masses",
  "moments",
  "unweighed",
  "properties",
  "dimensions",
  "statedRig",
  "frictions",
  "yields",
  "fractures",
  "beams",
  "drag",
  "outcome",
  "restitution",
];
