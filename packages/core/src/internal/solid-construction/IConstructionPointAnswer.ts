import type { IAutoMovieLoftContract } from "@automovie/interface";

import type { solidSurfacePoint } from "../solid-trace/solidSurfacePoint";
import type { IConstructionSample } from "./IConstructionSample";

/** Native point result in world millimetres, with generating diagnostics. */
export interface IConstructionPointAnswer {
  readonly type: "point";
  readonly request: IConstructionSample;
  readonly diagnostics: readonly IAutoMovieLoftContract.IDiagnostic[];
  readonly result: ReturnType<typeof solidSurfacePoint>;
}
