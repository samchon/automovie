import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import * as AutoMovieGeometrySolidCycleOperations from "../../operations/AutoMovieGeometrySolidCycleOperations";

type ISolidCyclePrepared = AutoMovieGeometrySolidCycleOperations.ISolidCyclePrepared;
const solidCycleHeld = AutoMovieGeometrySolidCycleOperations.solidCycleHeld;

export function solidBodyMergeKept(
  face: IAutoMovieSolidBody.IFace,
  u: number,
  v: number,
  preparedCycles?: readonly ISolidCyclePrepared[],
): IAutoMovieResult<boolean, IAutoMovieGeometryError, null> {
  if (face.sourceAtlas !== undefined) {
    const original = face.sourceAtlas.atlas.kept(face.sourceAtlas.face, u, v);
    if (!original.success || !original.value) return original;
  }
  for (let k: number = 0; k < face.cycles.length; k++) {
    const held = solidCycleHeld(
      face.cycles[k]!,
      u,
      v,
      face.surface.period,
      preparedCycles?.[k],
    );
    if (!held.success || !held.value) return held;
  }
  return { success: true, value: true };
}
