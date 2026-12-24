import type { StatementField } from "./StatementField";

/** The fields of one record in the order of its interface, beside its `type`. */
export type StatementFields = Readonly<Record<string, StatementField>>;
