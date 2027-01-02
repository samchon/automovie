import type { AutoMovieArchetypeWheelModule } from "./AutoMovieArchetypeWheelModule";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareWheelModulePart } from "../../internal/templates/wheel-assembly/declareWheelModulePart";

/** Shared declarations for wheel assembly composition. */
export namespace AutoMovieArchetypeWheelAssembly {
  /**
   * Compose a rotating wheel module by permanently mounting a wheel onto a rotating hub flange.
   *
   * Keeps one single `spin` coordinate and optionally publishes a coaxial rolling `road` band.
   */
  export function compose(params?: AutoMovieArchetypeWheelModule.IModuleParams): IAutoMoviePartAssembly {
    return declareWheelModulePart(params);
  }
}
