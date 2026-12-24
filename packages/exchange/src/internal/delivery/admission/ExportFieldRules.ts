import type { IExportFieldRule } from "./IExportFieldRule";

/**
 * One entry for each field of a record, so that a new field fails the type check
 * until it has one. `null` stands for a field that the file holds, or whose effect
 * another field of the table reports.
 */
export type ExportFieldRules<T extends object> = {
  readonly [K in keyof Required<T>]: IExportFieldRule<
    NonNullable<T[K]>
  > | null;
};
