import { AutoMovieCoreSoftBody } from "@automovie/core";
import type {
  IAutoMovieGarmentHistory,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionMovementClothFollow,
  IAutoMovieResult,
  IAutoMovieSoftBodySurface,
} from "@automovie/interface";

import type { AutoMovieMotionGarmentPose as Pose } from "../../../garment/AutoMovieMotionGarmentPose";

/**
 * Read a followed garment from its performance as a garment history.
 *
 * The performance solved the cloth once, at its own fixed step, from its
 * wearer's displayed bones. The history reads that solve at a film second and
 * draws its surface with the cloth's own triangles and UVs, so the preview,
 * the render and the export show the same cloth without another solve.
 *
 * @param performance The compiled performance that staged the cloth.
 * @param props The cloth's prop, the movement and the generation names.
 * @returns The history over the performance, or the performance's soft
 *   findings with whatever of the history still plays.
 */
export function recordFollowedGarment(
  performance: Pick<IAutoMovieMotionHumanPerformance.IView, "soft" | "end">,
  props: Pose.IFollowed,
): IAutoMovieResult<IAutoMovieGarmentHistory, IAutoMovieMotionError, IAutoMovieGarmentHistory | null> {
  const { subject, item, cut, material, movement }: Pose.IFollowed = props;
  const { cloth, wearer }: IAutoMovieMotionMovementClothFollow = movement;
  const solved: ReturnType<typeof performance.soft> = performance.soft(subject);
  if (!solved.success && solved.value === null)
    return { success: false, value: null, errors: solved.errors };
  const read: (t: number) => number[] = solved.value!;
  const surface: (
    state: { positions: number[]; step: number },
  ) => IAutoMovieSoftBodySurface = AutoMovieCoreSoftBody.prepareSoftBodySurfaceGeometry(cloth);
  const stepAt: (t: number) => number = AutoMovieCoreSoftBody.prepareSoftBodyStepAt(cloth);
  const end: number = performance.end;
  const history: IAutoMovieGarmentHistory = {
    subject,
    item,
    cut,
    material,
    start: 0,
    end,
    sample(t: number): IAutoMovieGarmentHistory.IFrame | null {
      if (!(t >= 0 && t <= end)) return null;
      return {
        time: t,
        support: wearer,
        surface: surface({ positions: read(t), step: stepAt(t) }),
      };
    },
  };
  return solved.success
    ? { success: true, value: history }
    : { success: false, value: history, errors: solved.errors };
}
