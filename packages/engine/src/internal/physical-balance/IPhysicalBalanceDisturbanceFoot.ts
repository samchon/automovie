import type { AutoMovieEnginePhysicalSupportSole } from "../../physics/AutoMovieEnginePhysicalSupportSole";

export interface IPhysicalBalanceDisturbanceFoot {
  foot: ReturnType<typeof AutoMovieEnginePhysicalSupportSole.prepareFoot>;
  side: ReturnType<typeof AutoMovieEnginePhysicalSupportSole.prepareSide>;
}
