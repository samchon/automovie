import type { ISpan as IPrepareHumanFlightTetherSpan } from "./ISpan";

export interface IElastic {
  read: IPrepareHumanFlightTetherSpan["read"];
  lowest: number;
  release: () => number;
}
