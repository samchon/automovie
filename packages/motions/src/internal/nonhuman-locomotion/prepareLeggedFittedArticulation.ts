import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { placeHumanKeys } from "../prepared-tracks/placeHumanKeys";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { type LeggedArticulationGuide } from "./leggedArticulation-operations/LeggedArticulationGuide";
import { prepareLeggedArticulation } from "./leggedArticulation-operations/prepareLeggedArticulation";
import type { ILeggedFittedArticulationFailure } from "./leggedFittedArticulation-operations/ILeggedFittedArticulationFailure";
import type { ILeggedFittedArticulationGoal } from "./leggedFittedArticulation-operations/ILeggedFittedArticulationGoal";
import type { ILeggedFittedArticulationKey } from "./leggedFittedArticulation-operations/ILeggedFittedArticulationKey";
import type { ILeggedFittedArticulationProps } from "./leggedFittedArticulation-operations/ILeggedFittedArticulationProps";
import type { ILeggedFittedArticulationSuccess } from "./leggedFittedArticulation-operations/ILeggedFittedArticulationSuccess";
import { readLeggedAttitudeDegrees } from "./leggedFittedArticulation-operations/readLeggedAttitudeDegrees";

/**
 * Fit a limb's joint track against its displayed sole's path.
 *
 * The contact keys keep their stance-side rates as the joint track gains
 * refinement keys. TOWR starts at the contact phase nodes (d6c6787,
 * towr/src/nodes_variables_phase_based.cc, BSD-3-Clause).
 */
export function prepareLeggedFittedArticulation(
  props: ILeggedFittedArticulationProps,
): ILeggedFittedArticulationSuccess | ILeggedFittedArticulationFailure {
  const fits: Map<number, ILeggedFittedArticulationKey> = new Map();
  const { RIGID, SITE_ATTITUDE } = AutoMovieEngineFilmTolerance;
  let guide!: LeggedArticulationGuide;
  try {
    placeHumanKeys({
      times: props.times,
      error(times: readonly number[]): (t: number) => number {
        const keys: ILeggedFittedArticulationKey[] = times.map((time: number): ILeggedFittedArticulationKey => {
          const previous: ILeggedFittedArticulationKey | undefined = fits.get(time);
          if (previous !== undefined) return previous;
          const rotations: readonly IAutoMovieQuaternion[] = props.fit(time);
          const frame: IAutoMovieRigidTransform = props.sample(time, rotations);
          const goal: ILeggedFittedArticulationGoal = props.goal(time);
          const miss: number = AutoMovieEngineVector3.distance(
            frame.position,
            goal.target,
          );
          if (miss > RIGID)
            throw new RangeError(
              `The foot misses its goal by ${miss} m at ${time} s, outside ${RIGID} m.`,
            );
          const fitted: ILeggedFittedArticulationKey = {
            time,
            rate: props.rates.get(time) ?? "both",
            rotations,
            flat: readLeggedAttitudeDegrees(frame.rotation, goal.rotation) <= SITE_ATTITUDE,
          };
          fits.set(time, fitted);
          return fitted;
        });
        guide = prepareLeggedArticulation(keys);
        const firstAfter: (t: number) => number =
          AutoMovieEngineKeyframeSearch.prepareFirstAfter(
            times.length,
            (index: number): number => times[index]!,
          );
        return (t: number): number => {
          const goal: ILeggedFittedArticulationGoal = props.goal(t);
          let frame: IAutoMovieRigidTransform;
          try {
            frame = props.sample(t, guide(t));
          } catch (error) {
            if (error instanceof RangeError) return Infinity;
            throw error;
          }
          const miss: number =
            AutoMovieEngineVector3.distance(frame.position, goal.target) / RIGID;
          // When a fitted end could reach only the point, the curve keeps
          // that point. An unattainable sole attitude is not a second target.
          const next: number = firstAfter(t);
          return keys[next - 1]!.flat && keys[next]!.flat
            ? Math.max(miss, readLeggedAttitudeDegrees(frame.rotation, goal.rotation) / SITE_ATTITUDE)
            : miss;
        };
      },
    });
    return { success: true, value: guide };
  } catch (error) {
    if (
      error instanceof AutoMovieMotionHumanRefusal ||
      error instanceof RangeError
    )
      return { success: false, reason: error.message };
    throw error;
  }
}

