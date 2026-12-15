import type { AutoMovieCorePhysicalSupportSole } from "../../physics/contact/AutoMovieCorePhysicalSupportSole";

export interface IPhysicalBalanceDisturbanceFoot {
  foot: ReturnType<typeof AutoMovieCorePhysicalSupportSole.prepareFoot>;
  side: ReturnType<typeof AutoMovieCorePhysicalSupportSole.prepareSide>;
}
