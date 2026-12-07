import type { AutoMovieEnginePhysicalFootstepAdjustor } from "../../physics/AutoMovieEnginePhysicalFootstepAdjustor";
import type { AutoMovieEnginePhysicalOneStepCaptureRegion } from "../../physics/AutoMovieEnginePhysicalOneStepCaptureRegion";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalPushRecovery } from "../../physics/AutoMovieEnginePhysicalPushRecovery";
import { advanceGlitchFilter } from "../glitch-filter/advanceGlitchFilter";
import { glitchFilterTicks } from "../glitch-filter/glitchFilterTicks";
import { setGlitchFilter } from "../glitch-filter/setGlitchFilter";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN } from "./PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN";
import { PHYSICAL_PUSH_RECOVERY_SAFE_WINDOW } from "./PHYSICAL_PUSH_RECOVERY_SAFE_WINDOW";
import { physicalPushRecoverySelectSwingTime } from "./physicalPushRecoverySelectSwingTime";
import { physicalPushRecoverySwingTimes } from "./physicalPushRecoverySwingTimes";
import { preparePhysicalCaptureRegionComputeAt } from "./preparePhysicalCaptureRegionComputeAt";
import { preparePhysicalFootstepAdjustorAdjust } from "./preparePhysicalFootstepAdjustorAdjust";

export function preparePhysicalPushRecoveryCheckAndUpdate(
  periods: AutoMovieEnginePhysicalPushRecovery.IPeriods,
  region: AutoMovieEnginePhysicalOneStepCaptureRegion.IPrepareInput,
): (
  foot: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
) => (input: AutoMovieEnginePhysicalPushRecovery.ICheckAndUpdateInput) => AutoMovieEnginePhysicalPushRecovery.ICheckAndUpdateResult {
  const window: number = glitchFilterTicks(
    PHYSICAL_PUSH_RECOVERY_SAFE_WINDOW,
    periods.period,
    periods.dt,
  );
  const prepareFoot =
    preparePhysicalCaptureRegionComputeAt(region);
  const defaultTimes: readonly number[] = physicalPushRecoverySwingTimes(
    1.0,
    periods.dt,
  );
  return (foot: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[]) => {
    const at = prepareFoot(foot);
    const support: AutoMovieEnginePhysicalPlanarPolygon.IPoint =
      planarPolygonCentroid(foot);
    return (input: AutoMovieEnginePhysicalPushRecovery.ICheckAndUpdateInput): AutoMovieEnginePhysicalPushRecovery.ICheckAndUpdateResult => {
      const { capture, omega }: AutoMovieEnginePhysicalPushRecovery.ICheckAndUpdateInput = input;
      const remaining: number = input.remaining ?? 1.0;
      const compute = at({ capture, omega });
      const preferred: AutoMovieEnginePhysicalPushRecovery.ISwingTime = physicalPushRecoverySelectSwingTime(
        input.remaining === undefined
          ? defaultTimes
          : physicalPushRecoverySwingTimes(remaining, periods.dt),
        compute,
        (polygon) => polygon.length > 0,
      );
      const region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
        preferred.region ?? compute(preferred.time);
      function kept(state: AutoMovieEnginePhysicalPushRecovery.IState): AutoMovieEnginePhysicalPushRecovery.ICheckAndUpdateResult {
        return {
          state,
          position: { ...input.position },
          adjusted: false,
          region,
        };
      }
      if (!input.state.large)
        return kept({
          ...input.state,
          safe: advanceGlitchFilter({
            state: input.state.safe,
            value: true,
            window,
          }),
        });
      if (remaining < PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN) return kept({ ...input.state });
      if (input.state.recovering) return kept({ ...input.state });
      const adjusted: AutoMovieEnginePhysicalFootstepAdjustor.IResult =
        preparePhysicalFootstepAdjustorAdjust({
          support,
          region,
        })({ position: input.position, outline: input.outline });
      if (!adjusted.adjusted) return kept({ ...input.state });
      return {
        state: {
          ...input.state,
          safe: setGlitchFilter(false),
          recovering: true,
        },
        position: adjusted.position,
        adjusted: true,
        region,
      };
    };
  };
}
