import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";
import { walkCadenceBeats } from "../../compose/locomotion/walkCadenceBeats";
import { walkCadencePeriod } from "../../compose/locomotion/walkCadencePeriod";
import { walkStationResolve } from "../../compose/locomotion/walkStationResolve";
import { walkStationRests } from "../../compose/locomotion/walkStationRests";
import { walkWalking } from "../../compose/locomotion/walkWalking";
import { HumanGaitCounted } from "./HumanGaitCounted";
import { HumanGaitDistance } from "./HumanGaitDistance";
import { HumanGaitRegulated } from "./HumanGaitRegulated";
import { prepareHumanGaitStyled } from "./prepareHumanGaitStyled";
import type { IDOUBLEItem } from "./IDOUBLEItem";
import { HUMAN_GAIT_MARCH } from "./HUMAN_GAIT_MARCH";

/*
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
      const drill: IDOUBLEItem = HumanGaitRegulated(context.params);
      const beats: number[] =
        context.params.cadence === undefined
          ? []
          : walkCadenceBeats(context, context.params.cadence);
      const cadence: number =
        beats.length < 2 ? drill.cadence : 60 / walkCadencePeriod(beats);

      // The whole number of steps nearest the way in drill steps, taken at the cadence: the step and the speed follow from them. A march keeping station takes as many steps as the cadence fits in the station's span, and the step gives.
      const resolved: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.IMarch> =
        walkStationResolve(context);
      const way: number = HumanGaitDistance(resolved);
      const station: IAutoMovieMotionHumanFormation.IStation | undefined =
        context.params.station;
      const count: number =
        station === undefined
          ? Math.max(2, Math.round(way / drill.step))
          : Math.max(
              2,
              Math.round(
                ((walkStationRests(context, station) - context.offset) *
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
