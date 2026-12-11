import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { walkCadenceBeats } from "../walk-cadence/walkCadenceBeats";
import { walkCadencePeriod } from "../walk-cadence/walkCadencePeriod";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { HUMAN_GAIT_MARCH } from "./HUMAN_GAIT_MARCH";
import { HumanGaitCounted } from "./HumanGaitCounted";
import { HumanGaitDistance } from "./HumanGaitDistance";
import { HumanGaitRegulated } from "./HumanGaitRegulated";
import type { IDOUBLEItem } from "./IDOUBLEItem";
import { prepareHumanGaitStyled } from "./prepareHumanGaitStyled";
import { walkStationResolve } from "./walkStationResolve";
import { walkWalking } from "./walkWalking";
import type { IPreparedWalkStation } from "./IPreparedWalkStation";
import type { IResolvedWalkStation } from "./IResolvedWalkStation";

/**
 * A march: the drill step at the drill cadence, the arms swung straight.
 */
export const humanGaitMarch: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.IMarch> =
  prepareHumanGaitStyled(
    "march",
    (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.IMarch>,
    ): IAutoMovieMotionHumanWalkGait => {
      const l: number = context.body.measure.hipHeight;

      // The cadence and the drill step: the regulation's time, or the beat track's period when the march keeps step to one.
      const drill: IDOUBLEItem = requireHumanValidation(HumanGaitRegulated(context, context.params));
      const timed: ReturnType<typeof walkCadenceBeats> | undefined =
        context.params.cadence === undefined
          ? undefined
          : walkCadenceBeats(context, context.params.cadence);
      for (const warning of timed?.warnings ?? []) context.notice?.(warning);
      const beats: number[] = timed === undefined ? [] : requireHumanValidation(timed);
      const cadence: number =
        beats.length < 2 ? drill.cadence : 60 / walkCadencePeriod(beats);

      // The whole number of steps nearest the way in drill steps, taken at the cadence: the step and the speed follow from them. A march keeping station takes as many steps as the cadence fits in the station's span, and the step gives.
      const resolved: IResolvedWalkStation<IAutoMovieMotionHumanGait.IMarch> = requireHumanValidation(walkStationResolve(context));
      const way: number = HumanGaitDistance(resolved.context);
      const station: IPreparedWalkStation | undefined = resolved.station;
      const count: number =
        station === undefined
          ? Math.max(2, Math.round(way / drill.step))
          : Math.max(
              2,
              Math.round(
                ((station.end - context.offset) *
                  cadence) /
                  60,
              ),
            );
      const step: number = HumanGaitCounted(way, count);
      const speed: number = (step * cadence) / 60;
      return {
        ...walkWalking(
          (speed * speed) / (AutoMovieEngineGravity.STANDARD * l),
        ),
        step: (): number => step / l,
        arms: HUMAN_GAIT_MARCH.arms,
        unevenness: HUMAN_GAIT_MARCH.unevenness,
        called: true,
      };
    },
  );
