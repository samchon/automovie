import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import * as AutoMovieGeometrySolidCycleOperations from "../../operations/AutoMovieGeometrySolidCycleOperations";
import { withGeometryWarnings } from "../geometry-result/withGeometryWarnings";

type ISolidCyclePrepared = AutoMovieGeometrySolidCycleOperations.ISolidCyclePrepared;
const solidCycleHeld = AutoMovieGeometrySolidCycleOperations.solidCycleHeld;

export function solidBodyMergeKept(
  face: IAutoMovieSolidBody.IFace,
  u: number,
  v: number,
  preparedCycles?: readonly ISolidCyclePrepared[],
): IAutoMovieResult<boolean, IAutoMovieGeometryError, null> {
  let warnings: IAutoMovieGeometryError[] | undefined;
  if (face.sourceAtlas !== undefined) {
    const original = face.sourceAtlas.atlas.kept(face.sourceAtlas.face, u, v);
    if (!original.success || !original.value) return original;
    if (original.warnings !== undefined) warnings = [...original.warnings];
  }
  for (let k: number = 0; k < face.cycles.length; k++) {
    const held = solidCycleHeld(
      face.cycles[k]!,
      u,
      v,
      face.surface.period,
      preparedCycles?.[k],
    );
    if (!held.success || !held.value) return withGeometryWarnings(warnings, held);
    if (held.warnings !== undefined) (warnings ??= []).push(...held.warnings);
  }
  return warnings === undefined
    ? { success: true, value: true }
    : { success: true, value: true, warnings };
}
