import type { IAutoMovieMotionGround, IAutoMovieMotionStride } from "@automovie/interface";
import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";

import type { IFrame } from "./IFrame";
import type { IIndexed } from "./IIndexed";
import { prepareStance } from "./prepareStance";
import type { IStanceResult } from "./IStanceResult";
import { prepareSample } from "./prepareSample";

/**
 * The plan over its windows, each planted once: reads clamp to the planned
 * window.
 */
export function prepareFoot(
  props: IFrame,
  ground: IAutoMovieMotionGround,
  windows: readonly IIndexed[],
): IAutoMovieMotionStride.ISuccess | IAutoMovieMotionStride.IFailure {
  const search: IAutoMovieMotionStride.IFootholdSearch | undefined =
    props.foothold;
  const minimum: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  const spacing: number = search?.spacing ?? minimum;
  if (search !== undefined) {
    if (!Number.isFinite(search.radius) || search.radius < 0)
      return {
        success: false,
        reason: `the foothold radius ${search.radius} m must be finite and nonnegative`,
      };
    if (!Number.isFinite(spacing) || spacing < minimum)
      return {
        success: false,
        reason: `the foothold spacing ${spacing} m must be finite and at least ${minimum} m`,
      };
  }
  const stance: ReturnType<typeof prepareStance> = prepareStance(
    props,
    ground,
    spacing,
  );
  const stances: IAutoMovieMotionStride.IStance[] = [];
  for (const window of windows) {
    const planted: IStanceResult = stance(window);
    if (!planted.success) return planted;
    stances.push(planted.value);
  }
  const sample: (t: number) => IAutoMovieMotionStride.IFoot = prepareSample(
    props,
    stances,
  );
  const { start, end }: IFrame = props;
  return {
    success: true,
    value: {
      stances: stances.map(
        (
          stance: IAutoMovieMotionStride.IStance,
        ): IAutoMovieMotionStride.IStance => ({
          ...stance,
          position: { ...stance.position },
          ...(stance.normal === null || stance.normal === undefined
            ? {}
            : { normal: { ...stance.normal } }),
        }),
      ),
      sample: (t: number): IAutoMovieMotionStride.IFoot =>
        sample(Math.min(Math.max(t, start), end)),
    },
  };
}
