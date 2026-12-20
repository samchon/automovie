import type { ISelector } from "./ISelector";

export interface IObservation {
  readonly type: "input";
  readonly collection: string;
  readonly id: string | undefined;
  readonly path: readonly (string | number | ISelector)[];
  readonly mode: "index" | "presence" | "value";
  readonly digest: string | undefined;
  readonly durability: number;
  readonly revision: number;
  readonly created?: number;
}
