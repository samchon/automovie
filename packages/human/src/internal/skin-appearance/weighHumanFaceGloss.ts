import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";

import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { unwrapHumanFacePoint } from "../skin-relief/unwrapHumanFacePoint";
import { weighHumanFaceSkin } from "../skin-relief/weighHumanFaceSkin";
import { HUMAN_FACE_GLOSS as GLOSS } from "./HUMAN_FACE_GLOSS";
import type { IHumanFaceGloss } from "./IHumanFaceGloss";

/**
 * Gloss of the skin at one point: the measured regions of the face, joined
 * smoothly, and the body beyond them.
 *
 * Every region lies between the wearer's own landmarks: the forehead over the
 * brows, the nose as wide as its wings, the lids round the opening of the eye,
 * the upper lip and the chin as wide as the mouth's middle, and the jaw beside
 * them. The cheek is what is left.
 *
 * ESTIMATE: the widths of the passages.
 *
 * @param face Wearer's landmarks.
 * @param x Forward rest place, metres.
 * @param y Upward rest place, metres.
 * @param z Rightward rest place, metres.
 * @param facing Forward component of the unit surface normal.
 */
export function weighHumanFaceGloss(
  face: Pick<
    IHumanFaceLandmarks,
    "axis" | "browPeak" | "eye" | "eyeOuter" | "foreheadTop" | "menton" | "mouthLine" | "noseBase" | "noseWing" | "radius"
  >,
  x: number,
  y: number,
  z: number,
  facing: number,
): IHumanFaceGloss {
  const v: number = 1000 * y;
  const bare: number = weighHumanFaceSkin(face, v, facing);
  if (bare === 0) return GLOSS.body;
  const u: number = Math.abs(unwrapHumanFacePoint(face, x, z));
  const wing: number = face.noseWing[0];
  const brow: number = face.browPeak[1];
  const half: number = face.eyeOuter[0] - face.eye[0];
  const lower: number = U.smoothstepBetween(
    face.noseBase,
    face.mouthLine - 8,
    v,
  );
  let strength: number = GLOSS.cheek.strength;
  let width: number = GLOSS.cheek.width;
  const lay = (region: IHumanFaceGloss, share: number): void => {
    strength += share * (region.strength - strength);
    width += share * (region.width - width);
  };
  lay(GLOSS.jaw, lower * U.smoothstepBetween(1.4 * wing, 2.2 * wing, u));
  lay(
    GLOSS.lid,
    U.smoothstepBetween(
      1.4,
      0.8,
      AutoMovieGeometryMath.hypot(
        (u - face.eye[0]) / (1.2 * half),
        (v - face.eye[1]) / (0.7 * half),
      ),
    ),
  );
  lay(GLOSS.forehead, U.smoothstepBetween(brow - 6, brow + 8, v));
  lay(GLOSS.nose, U.smoothstepBetween(1.4 * wing, 0.8 * wing, u) *
    U.smoothstepBetween(face.noseBase - 4, face.noseBase + 4, v) * U.smoothstepBetween(brow + 2, brow - 10, v));
  lay(GLOSS.upperLip, U.smoothstepBetween(2.2 * wing, 1.4 * wing, u) *
    U.smoothstepBetween(face.noseBase + 4, face.noseBase - 4, v) * U.smoothstepBetween(face.mouthLine - 2, face.mouthLine + 4, v));
  lay(
    GLOSS.chin,
    U.smoothstepBetween(1.9 * wing, 1.1 * wing, u) * U.smoothstepBetween(face.mouthLine - 4, face.mouthLine - 14, v),
  );
  return {
    strength: GLOSS.body.strength + bare * (strength - GLOSS.body.strength),
    width: GLOSS.body.width + bare * (width - GLOSS.body.width),
  };
}
