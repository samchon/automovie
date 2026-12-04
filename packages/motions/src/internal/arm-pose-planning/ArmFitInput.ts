import type { IArmFitField } from "./IArmFitField";

export type ArmFitInput =
  | null
  | boolean
  | string
  | number
  | IArmFitList
  | IArmFitRecord;

interface IArmFitList {
  readonly type: "list";
  readonly entries: readonly ArmFitInput[];
}

interface IArmFitRecord {
  readonly type: "record";
  readonly entries: readonly IArmFitField[];
}
