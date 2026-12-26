import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureRegion } from "../IHumanCaptureRegion";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import type { IHumanCaptureSurveyed } from "../IHumanCaptureSurveyed";
import { faceHumanCaptureAction } from "../faceHumanCaptureAction";
import { listHumanCaptureShots } from "../listHumanCaptureShots";
import { HUMAN_HEAD_FACES } from "./HUMAN_HEAD_FACES";

/**
 * List the pictures of a person's head: at rest from around, then each face, then at rest again.
 *
 * Every picture begins at the side neck point, where the line of the shoulder leaves the neck, so
 * neither a shoulder nor the chest enters it and the person needs no clothes. The
 * body stands neutral and every view is level, because the height of that point holds only there.
 *
 * @param measures The person's resolved measures, millimetres.
 * @reference ISO 8559-1:2017, side neck point.
 */
export function listHumanHeadShots(
  { stature, sideNeckPointHeight }: Pick<IAutoMovieHumanBodyMeasures, "stature" | "sideNeckPointHeight">,
  pose: IHumanCaptureSurveyed["pose"],
): readonly IHumanCaptureShot[] {
  const neutral: IHumanCaptureAction = pose("neutral");
  const head: IHumanCaptureRegion = {
    name: "head", bones: ["head"], heights: [sideNeckPointHeight / 1000, stature / 1000 + HAIR],
    from: ["front", "front-right", "right"],
  };
  return listHumanCaptureShots([
    { actions: [neutral], of: [head], from: ["front", "front-right", "right", "front-left", "left", "back"] },
    {
      actions: [
        ...Object.entries(HUMAN_HEAD_FACES).map(([name, weights]): IHumanCaptureAction =>
          faceHumanCaptureAction(name, weights, neutral.pose)),
        { ...neutral, name: "return" },
      ],
      of: [head],
    },
  ]);
}

/** ESTIMATE: room for the hair above the vertex, metres. */
const HAIR: number = 0.05;
