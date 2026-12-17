import type {
  IAutoMovieLoftContract,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { IConstructionSample } from "./IConstructionSample";

/** Native jet result in world millimetres, with generating diagnostics. */
export interface IConstructionJetAnswer {
  readonly type: "jet";
  readonly request: IConstructionSample;
  readonly diagnostics: readonly IAutoMovieLoftContract.IDiagnostic[];
  readonly result: ReturnType<IAutoMovieSolidSurface["jet"]>;
}
