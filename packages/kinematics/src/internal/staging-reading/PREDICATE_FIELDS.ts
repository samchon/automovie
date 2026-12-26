import type { StatementField } from "./StatementField";
import type { StatementFields } from "./StatementFields";

const parts: StatementField = { type: "list", of: { type: "predicate" } };

/** What the fields of every predicate hold. */
export const PREDICATE_FIELDS: Readonly<Record<string, StatementFields>> = {
  within: {
    measure: { type: "measure" },
    within: { type: "bounds" },
    tolerance: { type: "number", bounds: { above: 0 } },
  },
  active: { statement: { type: "statement" } },
  after: { moment: { type: "moment" } },
  taken: { frame: { type: "frame" } },
  all: { of: parts },
  any: { of: parts },
  not: { of: { type: "predicate" } },
};
