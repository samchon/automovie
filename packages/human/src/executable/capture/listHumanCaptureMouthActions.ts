import type {
  IAutoMovieBlendshapeChannel,
  IAutoMovieHumanPreparedSkin,
  IAutoMoviePose,
} from "@automovie/interface";

import { AutoMovieHumanJawPose } from "../../skeleton/pose/AutoMovieHumanJawPose";
import type { IAutoMovieHumanJawArticulation } from "../../typings/IAutoMovieHumanJawArticulation";
import type { IAutoMovieHumanJawPose } from "../../typings/IAutoMovieHumanJawPose";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import { listHumanCaptureTongueActions } from "./listHumanCaptureTongueActions";

/**
 * Take the jaw of one person through its own reach (#5096), the tongue through its controls (#5090)
 * and the lips through closures of an open jaw.
 *
 * The jaw opens by quarters of the widest opening that the person has, and goes forward and to each
 * side as far as the person's goes. The labels name the asked millimetres.
 */
export function listHumanCaptureMouthActions(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "skeleton" | "jaw" | "tongueMotions">,
): IHumanCaptureAction[] {
  const { skeleton, jaw: metric }: typeof prepared = prepared;
  const rest: IAutoMoviePose = { skeleton: skeleton.id, root: null, joints: [] };
  const face = (
    name: string,
    pose: IAutoMoviePose,
    channels: Readonly<Partial<Record<IAutoMovieBlendshapeChannel["channel"], number>>>,
  ): IHumanCaptureAction => ({
    name,
    sample: {
      pose,
      expression: {
        preset: "neutral", intensity: 1,
        blendshapes: Object.entries(channels).map(([channel, weight]) => ({ channel: channel as IAutoMovieBlendshapeChannel["channel"], weight })),
      },
    },
  });
  const jaw = (name: string, request: IAutoMovieHumanJawPose): IHumanCaptureAction => {
    const { flexion, jawForward, jawLeft, jawRight }: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(prepared, request);
    return {
      ...face(name, { ...rest, joints: [{ bone: "jaw", flexion, abduction: null, twist: null }] }, { jawForward, jawLeft, jawRight }),
      jaw: request,
    };
  };
  const widest: number = metric.type === "chord"
    ? AutoMovieHumanJawPose.opening(prepared, skeleton.bones.find(({ bone }) => bone === "jaw")?.constraint?.flexion?.max ?? 0)
    : metric.travel;
  const [left, right]: [number, number] = metric.type === "chord" ? [metric.lateral, metric.lateral] : [metric.left, metric.right];
  return [
    ...[0, 0.25, 0.5, 0.75, 1].map((share) => {
      const opening: number = share * widest;
      return jaw(`opening ${told(opening)} mm`, { opening });
    }),
    ...(metric.protrusion ? [jaw(`protrusion ${told(metric.protrusion)} mm`, { protrusion: metric.protrusion })] : []),
    ...(left ? [jaw(`left ${told(left)} mm`, { lateralExcursion: left })] : []),
    ...(right ? [jaw(`right ${told(right)} mm`, { lateralExcursion: -right })] : []),
    ...listHumanCaptureTongueActions(prepared),
    // ARKit's mouthClose is a seal of its own. The jaw stays open under it.
    // https://developer.apple.com/documentation/arkit/arfaceanchor/blendshapelocation/mouthclose
    ...([[0.5, 0.5], [1, 0.5], [1, 1]] as const).map(([jawOpen, mouthClose]) =>
      face(`jawOpen ${jawOpen} mouthClose ${mouthClose}`, rest, { jawOpen, mouthClose })),
  ];
}

/** Millimetres to a tenth, for a label. */
function told(millimetres: number): string {
  return String(Math.round(10 * millimetres) / 10);
}
