import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import type { IFrame } from "./IFrame";
import type { IIntern } from "./IIntern";

export interface IMemo extends IFrame {
  readonly id: string;
  readonly entry: string;
  readonly name: string;
  readonly digest: string;
  readonly key: IAutoMovieCompilerRegistry.IKey<unknown>;
  readonly argument?: IIntern;
  readonly arguments?: readonly IIntern[];
  readonly bytes: number;
  readonly owners: ReadonlyMap<object, number>;
  readonly inserted: number;
  extras: ReadonlyMap<object, number>;
  verified: number;
  access: number;
  count: number;
  references: number;
  visited: boolean;
  inSieve?: boolean;
  provisional?: boolean;
  sievePrev?: IMemo;
  sieveNext?: IMemo;
  value?: IIntern;
}
