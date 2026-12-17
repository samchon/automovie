import type {
  IAutoMovieHumanJawArticulation,
  IAutoMovieHumanJawPose,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";

import { AutoMovieHumanJawPose } from "../../skeleton/pose/AutoMovieHumanJawPose";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import { captureJointPose } from "./captureJointPose";
import { listHumanCaptureTongueActions } from "./listHumanCaptureTongueActions";

/**
 * Sample the jaw protocol in #5096 and the signed tongue controls in #5090.
 *
 * Jaw labels give requested millimetres. The sample carries the prepared
 * jaw's angle and bounded channel weights, which may saturate before the
 * requested excursion. Tongue controls share the comparison's open jaw.
 */
export function listHumanCaptureMouthActions(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "skeleton" | "jaw" | "tongueMotions">,
): IHumanCaptureAction[] {
  const skeleton: string = prepared.skeleton.id;
  function jaw(
    name: string,
    request: IAutoMovieHumanJawPose,
  ): IHumanCaptureAction {
    const motion: IAutoMovieHumanJawArticulation =
      AutoMovieHumanJawPose.read(prepared, request);
    return {
      name,
      jaw: request,
      sample: {
        pose: {
          skeleton,
          root: null,
          joints: [captureJointPose("jaw", motion.flexion)],
        },
        expression: {
          preset: "neutral",
          intensity: 1,
          blendshapes: [
            { channel: "jawForward", weight: motion.jawForward },
            { channel: "jawLeft", weight: motion.jawLeft },
            { channel: "jawRight", weight: motion.jawRight },
          ],
        },
      },
    };
  }
  // ARKit mouthClose describes an independent seal. Keep angular
  // opening fixed while changing the lip influence.
  // https://developer.apple.com/documentation/arkit/arfaceanchor/blendshapelocation/mouthclose
  function seal(opening: number, closure: number): IHumanCaptureAction {
    return {
      name: "jawOpen " + opening + " mouthClose " + closure,
      sample: {
        pose: { skeleton, root: null, joints: [] },
        expression: {
          preset: "neutral",
          intensity: 1,
          blendshapes: [
            { channel: "jawOpen", weight: opening },
            { channel: "mouthClose", weight: closure },
          ],
        },
      },
    };
  }
  // Keep the historical comparison poses for unregistered captures.
  // Registered samples measure travel from the same neutral origin as poses.
  const metric: IAutoMovieHumanPreparedSkin["jaw"] = prepared.jaw;
  const registered: boolean = metric.type === "central-edge-ruler-v2";
  const openings: number[] = [0];
  if (metric.type === "central-edge-ruler-v2") {
    for (const fraction of [0.25, 0.5, 0.75, 1])
      openings.push(metric.travel * fraction);
  } else openings.push(13.2, 26.5, 39.7, 52.9);
  const protrusion: number = registered ? metric.protrusion : 8.5;
  const left: number = metric.type === "chord" ? 10.35 : metric.left;
  const right: number = metric.type === "chord" ? 10.35 : metric.right;
  return [
    ...openings.map(
      (opening: number): IHumanCaptureAction =>
        jaw(`opening ${opening} mm`, { opening }),
    ),
    ...(protrusion ? [jaw(`protrusion ${protrusion} mm`, { protrusion })] : []),
    ...(left ? [jaw(`left ${left} mm`, { lateralExcursion: left })] : []),
    ...(right ? [jaw(`right ${right} mm`, { lateralExcursion: -right })] : []),
    ...listHumanCaptureTongueActions(prepared),
    seal(0.5, 0.5),
    seal(1, 0.5),
    seal(1, 1),
  ];
}
