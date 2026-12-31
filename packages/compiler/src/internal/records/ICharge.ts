/** One allocation and the direct storage held until its final reference leaves. */
export interface ICharge {
  readonly bytes: number;
  references: number;
  /** Private scratch still owned by the answer, measured separately from its visible data. */
  workspace?: number;
  /** A settled answer held directly by records, with its links charged by each record. */
  direct?: ReadonlyMap<object, number>;
  children?: ReadonlyMap<object, number>;
}
