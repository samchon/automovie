import type { IStrikeLocator } from "../human-strike/IStrikeLocator";

export interface IParry {
  readonly locator: IStrikeLocator;
  readonly attackShare: number | undefined;
  readonly parryShare: number;
}
