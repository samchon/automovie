import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureGroup } from "../IHumanCaptureGroup";
import type { IHumanCaptureRegion } from "../IHumanCaptureRegion";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import type { IHumanCaptureSurveyed } from "../IHumanCaptureSurveyed";
import { faceHumanCaptureAction } from "../faceHumanCaptureAction";
import { listHumanCaptureShots } from "../listHumanCaptureShots";
import { HUMAN_HEAD_FACES } from "./HUMAN_HEAD_FACES";

/**
 * List the pictures of a person's head: at rest from around, then each face, then at rest again.
 *
 * A picture begins at the side neck point, where the line of the shoulder leaves the neck, so
 * neither a shoulder nor the chest enters it and the person needs no clothes. A face that opens the
 * jaw begins halfway from there to the notch of the breastbone, for the chin comes down to the neck.
 * The body stands neutral and every view is level, because these heights hold only there.
 *
 * @param measures The person's resolved measures, millimetres.
 * @reference ISO 8559-1:2017, side neck point.
 */
export function listHumanHeadShots(
  { stature, sideNeckPointHeight, suprasternaleHeight }: Pick<
    IAutoMovieHumanBodyMeasures, "stature" | "sideNeckPointHeight" | "suprasternaleHeight"
  >,
  pose: IHumanCaptureSurveyed["pose"],
): readonly IHumanCaptureShot[] {
  const neutral: IHumanCaptureAction = pose("neutral");
  const headFrom = (height: number): IHumanCaptureRegion => ({
    name: "head", bones: ["head"], heights: [height / 1000, stature / 1000 + HAIR],
    from: ["front", "front-right", "right"],
  });
  const head: IHumanCaptureRegion = headFrom(sideNeckPointHeight);
  const opened: IHumanCaptureRegion = headFrom((sideNeckPointHeight + suprasternaleHeight) / 2);
  return listHumanCaptureShots([
    { actions: [neutral], of: [head], from: ["front", "front-right", "right", "front-left", "left", "back"] },
    ...Object.entries(HUMAN_HEAD_FACES).map(([name, weights]): IHumanCaptureGroup => ({
      actions: [faceHumanCaptureAction(name, weights, neutral.pose)],
      of: [weights.jawOpen === undefined ? head : opened],
    })),
    // Turn the head under the same light and keep the camera level. Comparing the
    // two directions separates occlusion by the nose from a missing iris or lid.
    {
      actions: [-0.5, 0.5].map((turn) => pose({
        name: turn < 0 ? "turn-negative" : "turn-positive",
        stance: { neck: [0, 0, turn], head: [0, 0, turn] },
      })),
      of: [head], from: ["front", "front-right", "front-left"],
    },
    // The hair survey's midpoint pairs a ten-degree turn with a unilateral blink.
    // Repeat its pose with and without that blink, keeping the brow at half lift.
    {
      actions: [0, 1].map((blink) => faceHumanCaptureAction(
        blink ? "turn-wink" : "turn-open",
        { browOuterUpLeft: 0.5, eyeBlinkLeft: blink },
        { root: null, values: [{ coordinate: { of: "head", axis: "twist" }, value: 10 }] },
      )),
      of: [head], from: ["front"],
    },
    { actions: [{ ...neutral, name: "return" }], of: [head] },
  ]);
}

/** ESTIMATE: room for the hair above the vertex, metres. */
const HAIR: number = 0.05;
