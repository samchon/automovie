import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

/** Member binding is independent of the optional measurement request. */
export interface IArchetypeContactInspection {
  bind(object: THREE.Object3D, model: AutoMovieArchetype): void;
  read(
    time: IAutoMovieInspectionDiagnostics.ITime,
    lighting?: string,
  ): IAutoMovieInspectionDiagnostics;
}
