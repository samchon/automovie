import type { IAutoMovieLoftContract } from "@automovie/interface";

import type { ring } from "../loft/engineLoftChain/ring";
import type { IConstructionSample } from "./IConstructionSample";

/** Native section result in world millimetres, with generating diagnostics. */
export interface IConstructionSectionAnswer {
  readonly type: "section";
  readonly request: IConstructionSample;
  readonly diagnostics: readonly IAutoMovieLoftContract.IDiagnostic[];
  readonly result: ReturnType<typeof ring>;
}
