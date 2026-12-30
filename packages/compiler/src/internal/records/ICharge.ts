/** One allocation and the direct storage held until its final reference leaves. */
export interface ICharge {
  readonly bytes: number;
  references: number;
  children?: ReadonlyMap<object, number>;
}
