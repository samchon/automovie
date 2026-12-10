import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { placeHumanFittedKeys } from "../prepared-tracks/placeHumanFittedKeys";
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
  const { RIGID, SITE_ATTITUDE } = AutoMovieEngineFilmTolerance;
  // The guide of the keys the placement last measured, which are the keys it
  // returns: each placement round builds it once for its error.
  let guide!: LeggedArticulationGuide;
  let worst: { time: number; position: number; attitude: number; error: number } | undefined;
  try {
    placeHumanFittedKeys<ILeggedFittedArticulationKey>({
      times: props.times,
      fit(time: number): ILeggedFittedArticulationKey {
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
        const attitude: number = readLeggedAttitudeDegrees(frame.rotation, goal.rotation);
        if (goal.planted === true && attitude > SITE_ATTITUDE)
          throw new RangeError(
            `The planted foot misses its attitude by ${attitude} degrees at ${time} s, outside ${SITE_ATTITUDE} degrees.`,
          );
        return {
          time,
          rate: props.rates.get(time) ?? "both",
          rotations,
          flat: attitude <= SITE_ATTITUDE,
        };
      },
      error(
        keys: readonly ILeggedFittedArticulationKey[],
        times: readonly number[],
      ): (t: number) => number {
        guide = prepareLeggedArticulation(keys);
        worst = undefined;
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
          const position: number = AutoMovieEngineVector3.distance(frame.position, goal.target);
          const attitude: number = readLeggedAttitudeDegrees(frame.rotation, goal.rotation);
          const next: number = firstAfter(t);
          const error: number = goal.planted === true || (keys[next - 1]!.flat && keys[next]!.flat)
            ? Math.max(position / RIGID, attitude / SITE_ATTITUDE)
            : position / RIGID;
          if (error > (worst?.error ?? 1)) worst = { time: t, position, attitude, error };
          return error;
        };
      },
    });
    return { success: true, value: guide };
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal && worst !== undefined && error.value === worst.time)
      return {
        success: false,
        reason: `The displayed sole differs by ${worst.position} m and ${worst.attitude} degrees at ${worst.time} s. ${error.reason}`,
      };
    if (
      error instanceof AutoMovieMotionHumanRefusal ||
      error instanceof RangeError
    )
      return { success: false, reason: error.message };
    throw error;
  }
}
