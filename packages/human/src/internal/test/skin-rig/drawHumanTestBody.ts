import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import type { IHumanSkinForms } from "../../profile-loft/IHumanSkinForms";
import { layHumanTrunk } from "../../profile-loft/limb/layHumanTrunk";
import { sketchHumanBody } from "../../profile-loft/limb/sketchHumanBody";
import type { IHumanTestBody } from "./IHumanTestBody";

/** Draw a person's body below the neck, without the cost of the face, with the usual forms or with stated ones. */
export function drawHumanTestBody(params: IAutoMovieHumanParameters, forms?: Pick<IHumanSkinForms, "leg">): IHumanTestBody {
  const joints: IHumanTestBody["joints"] = humanCanonicalJointsOf(params);
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const sketches: IHumanTestBody["sketches"] = sketchHumanBody(joints, body, layHumanTrunk(joints, body, notes), headOf(joints), notes, undefined, forms);
  return { body, joints, sketches, notes };
}

/** A round tube of level sketches in place of the head, which has no part in the trunk below the neck. */
function headOf({ neck, atlas }: IHumanTestBody["joints"]): Parameters<typeof sketchHumanBody>[3] {
  const at = (share: number): AutoMovieVector3Tuple => [0, neck![1] + share * (atlas![1] - neck![1]), neck![2]];
  return {
    detail: 5, start: at(-0.1), end: at(2.7),
    rows: [0, 1, 2].map((share) => Array.from({ length: 24 }, (_, i): AutoMovieVector3Tuple => {
      const [turn, [x, y, z]]: [number, AutoMovieVector3Tuple] = [2 * Math.PI * i / 24, at(share)];
      return [x + 52 * AutoMovieGeometryMath.cos(turn), y, z + 52 * AutoMovieGeometryMath.sin(turn)];
    })),
  };
}
