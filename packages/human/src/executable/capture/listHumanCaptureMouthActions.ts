import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { AutoMovieHumanJawPose } from "../../skeleton/pose/AutoMovieHumanJawPose";
import type { IAutoMovieHumanJawArticulation } from "../../typings/IAutoMovieHumanJawArticulation";
import type { IAutoMovieHumanJawPose } from "../../typings/IAutoMovieHumanJawPose";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import { faceHumanCaptureAction } from "./faceHumanCaptureAction";
import { listHumanCaptureTongueActions } from "./listHumanCaptureTongueActions";

/**
 * Take the jaw of one person through its own reach (#5096), the tongue through its controls (#5090)
 * and the lips through closures of an open jaw.
 *
 * The jaw opens by quarters of the widest opening that the person has, and goes forward and to each
 * side as far as the person's goes. The labels name the asked millimetres.
 */
export function listHumanCaptureMouthActions(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "model" | "jaw" | "tongueMotions">,
): IHumanCaptureAction[] {
  const { jaw: metric }: typeof prepared = prepared;
  const jaw = (name: string, request: IAutoMovieHumanJawPose): IHumanCaptureAction => {
    const { flexion, jawForward, jawLeft, jawRight }: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(prepared, request);
    return {
      ...faceHumanCaptureAction(name, { jawForward, jawLeft, jawRight }, {
        root: null, values: [{ coordinate: { of: "jaw", axis: "flexion" }, value: flexion }],
      }),
      jaw: request,
    };
  };
  return [
    ...[0, 0.25, 0.5, 0.75, 1].map((share) => {
      const opening: number = share * metric.travel;
      return jaw(`opening ${told(opening)} mm`, { opening });
    }),
    ...(metric.protrusion ? [jaw(`protrusion ${told(metric.protrusion)} mm`, { protrusion: metric.protrusion })] : []),
    ...(metric.lateral ? [1, -1].map((side) =>
      jaw(`${side > 0 ? "left" : "right"} ${told(metric.lateral)} mm`, { lateralExcursion: side * metric.lateral })) : []),
    ...listHumanCaptureTongueActions(prepared),
    // ARKit's mouthClose is a seal of its own. The jaw stays open under it.
    // https://developer.apple.com/documentation/arkit/arfaceanchor/blendshapelocation/mouthclose
    ...([[0.5, 0.5], [1, 0.5], [1, 1]] as const).map(([jawOpen, mouthClose]) =>
      faceHumanCaptureAction(`jawOpen ${jawOpen} mouthClose ${mouthClose}`, { jawOpen, mouthClose })),
  ];
}

/** Millimetres to a tenth, for a label. */
function told(millimetres: number): string {
  return String(Math.round(10 * millimetres) / 10);
}
