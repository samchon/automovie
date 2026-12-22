import { AutoMovieGeometryMotionSampling as Sampling } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanPosturalMood as Mood,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IHumanLayer } from "./IHumanLayer";
import type { ILayerSpan } from "./ILayerSpan";
import { layerShare } from "./layerShare";

/** Prepare a carriage as angles that stand over everything the performer does. */
export function preparePosturalMood(
  { performer, mood, span, interval }: preparePosturalMood.IProps,
): IAutoMovieResult<IHumanLayer, Registry.IRelative<string>, null> {
  const { pelvis = 0, lumbar = 0, thorax = 0, shoulderProtraction = 0, shoulderElevation = 0,
    neck = 0, head = 0, elbow = 0, blend } = mood;
  const { index, start, end, fade } = span;
  if (fade === 0 && ((start > interval.start && blend === undefined) || end < interval.end))
    return motionFailure("motion.layer", "timing", fade, "a fade at an edge inside the film",
      `The carriage of ${performer} would step in or out while the film runs.`, ["performers", performer, "layers", index]);
  const joints: readonly IHumanLayer.IJoint[] = ([
    ["hips", pelvis, 0], ["spine", lumbar, 0],
    // The two joints of the ribcage share the bend evenly.
    ["chest", thorax / 2, 0], ["upperChest", thorax / 2, 0],
    ["leftShoulder", shoulderProtraction, shoulderElevation], ["rightShoulder", shoulderProtraction, shoulderElevation],
    ["neck", neck, 0], ["head", head, 0], ["leftLowerArm", elbow, 0], ["rightLowerArm", elbow, 0],
  ] as const).flatMap(([bone, flexion, abduction]) =>
    flexion !== 0 || abduction !== 0 ? [{ bone, flexion, abduction, twist: 0 }] : []);
  const { share } = Sampling.prepareMinimumJerk();
  return { success: true, value: {
    performer, start, end, yields: false,
    keys: blend !== undefined && start + blend < end ? [start, start + blend, end] : [start, end],
    at: (second) => {
      const worn: number = layerShare(span, second) * (blend === undefined ? 1 : share((second - start) / blend));
      return {
        joints: joints.map(({ bone, flexion, abduction }) =>
          ({ bone, flexion: flexion * worn, abduction: abduction * worn, twist: 0 })),
        pelvis: { x: 0, y: 0, z: 0 },
      };
    },
  } };
}

export namespace preparePosturalMood {
  export interface IProps {
    readonly performer: string;
    readonly mood: Context.IData<Mood>;
    readonly span: Pick<ILayerSpan, "index" | "start" | "end" | "fade">;
    readonly interval: IAutoMovieMotionInterval;
  }
}
