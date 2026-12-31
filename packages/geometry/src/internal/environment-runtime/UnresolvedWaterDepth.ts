import { EnvironmentFault } from "./EnvironmentFault";

export class UnresolvedWaterDepth extends EnvironmentFault {
  public constructor(
    public readonly lower: number,
    public readonly upper: number,
  ) {
    super(["waters"], `Route depth remains between ${lower} and ${upper} m.`);
  }
}
