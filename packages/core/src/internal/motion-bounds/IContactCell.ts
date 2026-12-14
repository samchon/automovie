import type { IContactProbe } from "./IContactProbe";

export interface IContactCell {
  readonly first: IContactProbe;
  readonly end: number;
  readonly last: IContactProbe | undefined;
}
