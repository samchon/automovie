import type { IQuery } from "./IQuery";

export interface IIntern {
  readonly digest: string;
  readonly result: ReturnType<IQuery["execute"]>;
  readonly bytes: number;
  readonly owners: ReadonlyMap<object, number>;
  durability: number;
  references: number;
}
