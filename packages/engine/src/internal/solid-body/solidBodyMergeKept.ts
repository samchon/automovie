import type {
  IAutoMovieSolidBody,
  IAutoMovieSolidCycle,
} from "@automovie/interface";

import { solidCycleHeld } from "../solid-cycle/solidCycleHeld";

export function solidBodyMergeKept(
  face: IAutoMovieSolidBody.IFace,
  u: number,
  v: number,
): boolean {
  return (
    (face.sourceAtlas === undefined ||
      face.sourceAtlas.atlas.kept(face.sourceAtlas.face, u, v)) &&
    face.cycles.every((c: IAutoMovieSolidCycle.ICycle): boolean =>
      solidCycleHeld(c, u, v, face.surface.period),
    )
  );
}
