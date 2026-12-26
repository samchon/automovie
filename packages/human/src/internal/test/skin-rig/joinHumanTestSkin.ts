import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanBodyAnatomySexOf } from "../../body-anatomy/body-anatomy/humanBodyAnatomySexOf";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_SKIN_ASSEMBLY } from "../../profile-loft/HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import type { IHumanSurface } from "../../profile-loft/IHumanSurface";
import { buildHumanSurface } from "../../profile-loft/buildHumanSurface";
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
  readonly sketches: Readonly<Record<string, IHumanSkinSketch>>;
  readonly surface: IHumanSurface | null;
  /** Milliseconds of the parts and of their join. */
  readonly times: readonly [parts: number, join: number];
} {
  const start: number = performance.now();
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(params);
  const body: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(params);
  const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(params, body);
  const drawn: ReturnType<typeof sketchHumanSkin> = sketchHumanSkin(joints, body, head);
  const between: number = performance.now();
  if (!join) return { sketches: drawn.sketches, surface: null, times: [between - start, 0] };
  const { mouth } = registerHumanSkinFace(drawn.face, joints, humanBodyAnatomySexOf(params), HUMAN_SKIN_ACCURACY, head.face.mouth.dentition);
  const sketches: Readonly<Record<string, IHumanSkinSketch>> = { ...drawn.sketches, "mouth.sac": sketchHumanOralLining(mouth, HUMAN_SKIN_ACCURACY) };
  const surface: IHumanSurface = buildHumanSurface(HUMAN_SKIN_ASSEMBLY, sketches);
  return { sketches, surface, times: [between - start, performance.now() - between] };
}
