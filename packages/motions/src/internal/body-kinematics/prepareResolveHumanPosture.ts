import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareAssembleHumanPosture } from "../../posture/internal/prepareAssembleHumanPosture";
import { prepareFitHumanPosture } from "../../posture/internal/prepareFitHumanPosture";

/**
 * Resolve authored joints and limb goals into a canonical pose.
 *
 * The solve honors limb-goal dependencies. An explicit bone demand preserves
 * those world frames and falls back to complete fitting when needed. A base pose
 * supplies joints left unset by the posture.
 */
export function prepareResolveHumanPosture(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): (
  posture: IAutoMovieMotionHumanPosture,
  options?: IOptions,
) => IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
  const assemble = prepareAssembleHumanPosture(body);
  const fitOwn = prepareFitHumanPosture(body, requested, { assembled: true });
  const fitBase = prepareFitHumanPosture(body, requested, { assembled: false });
  return (
    posture: IAutoMovieMotionHumanPosture,
    { base, near = {} }: IOptions = {},
  ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded => {
    // A base's records are not the assembly's own, so only a base-free assembly
    // skips the fits' admission.
    const seeded: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      (base === undefined ? fitOwn : fitBase)(assemble(posture, base), near);

    // The chest's compression moves no bone; the pose carries it to the
    // drawing.
    return posture.compression === undefined
      ? seeded
      : {
          ...seeded,
          pose: { ...seeded.pose, compression: posture.compression },
        };
  };
}

/*
 * What a fit starts from.
 */
interface IOptions {
  /*
   * A pose whose joints replace clinical zero for unset bones, such as a
   * transition's displayed pose; its root is ignored.
   */
  base?: IAutoMoviePose | undefined;

  /*
   * Each limb's nearby fit to continue; a limb not named is solved cold.
   */
  near?: IAutoMovieMotionHumanResolveHumanPosture.INear | undefined;
}
