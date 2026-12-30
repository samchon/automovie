import type { IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";

import { meshHumanShape } from "../../../executable/capture/meshHumanShape";
import { humanBodyAnatomyPrepare } from "../../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { readHumanFingerGirths } from "../../digit/readHumanFingerGirths";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_SKIN_ASSEMBLY } from "../../profile-loft/HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import type { IHumanSurface } from "../../profile-loft/IHumanSurface";
import { sealHumanMeshLips } from "../../profile-loft/face/sealHumanMeshLips";
import { sketchHumanOralLining } from "../../profile-loft/face/sketchHumanOralLining";
import { sketchHumanSkin } from "../../profile-loft/sketchHumanSkin";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";

/**
 * Draw a person's whole skin without binding it.
 *
 * @param join Without it the parts are drawn and not joined.
 */
export function joinHumanTestSkin(params: IAutoMovieHumanParameters, join: boolean = true): {
  readonly joints: ReturnType<typeof humanCanonicalJointsOf>;
  readonly body: IAutoMovieHumanBodyMeasures;
  readonly sketches: Readonly<Record<string, IHumanSkinSketch>>;
  readonly surface: IHumanSurface | null;
  /** Milliseconds of the parts and of their join. */
  readonly times: readonly [parts: number, join: number];
} {
  const start: number = performance.now();
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const body = humanBodyAnatomyPrepare(params, notes, "measures");
  const joints = humanCanonicalJointsOf(params, body);
  const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(params, body);
  const drawn = sketchHumanSkin(
    joints, body, head, readHumanFingerGirths(params.extremities), undefined, params.design?.parts,
    undefined, HUMAN_SKIN_ACCURACY, undefined, undefined, params.extremities?.legs,
  );
  const between: number = performance.now();
  if (!join) return { joints, body, sketches: drawn.sketches, surface: null, times: [between - start, 0] };
  notes.push(...drawn.notes);
  const { mouth } = registerHumanSkinFace(
    drawn.face, joints, body.sex, HUMAN_SKIN_ACCURACY, head.face.mouth.dentition, notes, drawn.features,
  );
  const sketches: Readonly<Record<string, IHumanSkinSketch>> = { ...drawn.sketches, "mouth.sac": sketchHumanOralLining(mouth, HUMAN_SKIN_ACCURACY) };
  const sealed = meshHumanShape(HUMAN_SKIN_ASSEMBLY, sketches, drawn.face.mouth, sealHumanMeshLips, HUMAN_SKIN_ACCURACY);
  const surface: IHumanSurface = {
    ...sealed, normals: Float64Array.from(sealed.normals), notes: [...notes, ...sealed.notes],
  };
  return { joints, body, sketches, surface, times: [between - start, performance.now() - between] };
}
