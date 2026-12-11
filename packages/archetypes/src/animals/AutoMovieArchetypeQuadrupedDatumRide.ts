import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeRide } from "../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedFooting } from "./AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetypeQuadrupedGait } from "./AutoMovieArchetypeQuadrupedGait";
import { prepareArchetypeOperation } from "../internal/seeded-parameters/prepareArchetypeOperation";
import { readArchetypeOperation } from "../internal/seeded-parameters/readArchetypeOperation";

/** Types of {@link AutoMovieArchetypeQuadrupedDatumRide}. */
export namespace AutoMovieArchetypeQuadrupedDatumRide {
  /**
   * Ride over authored footing translated to the trajectory start datum.
   *
   * @param animal The quadruped, in its neutral pose.
   * @param trajectory The trajectory and authored world footing.
   * @param gait The gait for strides that do not name one.
   * @returns The ride, with samples in world coordinates.
   * The failure reports these input findings. When the trajectory start has no authored
   *   surface, and as the ordinary quadruped ride refuses.
   */
  export function ride<Affordance extends string, D extends string>(
    animal: AutoMovieArchetype<
      Affordance,
      D | AutoMovieArchetypeQuadrupedBody.Dimension
    >,
    trajectory: ITrajectory,
    gait?: AutoMovieArchetypeQuadrupedGait.Gait,
  ): AutoMovieArchetype.IAdmission<AutoMovieArchetypeRide.IRide<
    Affordance,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >> {
    return prepareArchetypeOperation(() => quadrupedDatumRide(animal, trajectory, gait));
  }

  /** A quadruped's trajectory with its authored footing required. */
  export interface ITrajectory extends AutoMovieArchetypeQuadruped.IRideTrajectory {
    /** The authored world footing; the ground under the start is the datum. */
    footing: AutoMovieArchetypeQuadrupedFooting.IScene;
  }
}

/*
 * A grounded ride on authored footing whose trajectory datum is the ground under
 * its start, for a ride that begins on a bank or bed far above or below Y=0.
 *
 * A trajectory starts on Y=0 and the ride keeps its body near that datum, so
 * footing far from it cannot be stood on. The ride here runs over the footing
 * lowered by the authored ground height under the trajectory's start, and every
 * sample and contact frame is raised by the same height: an exact vertical
 * translation of the whole scene. The returned `plan` stays in the ride's own
 * datum frame, so its placements' horizontal coordinates and headings are the
 * world's and its heights are relative to the datum.
 * @param animal The quadruped, in its neutral pose.
 * @param trajectory Its trajectory and the authored footing, in world metres.
 * @param gait The gait of every stride whose leg names none; the speed chooses
 * it when absent.
 * @returns The ride, its samples in the world.
 * When no authored surface lies under the
 * trajectory's start, and as `AutoMovieArchetypeQuadruped.ride` refuses.
 */
function quadrupedDatumRide<Affordance extends string, D extends string>(
  animal: AutoMovieArchetype<
    Affordance,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >,
  trajectory: AutoMovieArchetypeQuadrupedDatumRide.ITrajectory,
  gait?: AutoMovieArchetypeQuadrupedGait.Gait,
): AutoMovieArchetypeRide.IRide<
  Affordance,
  D | AutoMovieArchetypeQuadrupedBody.Dimension
> {
  type Dimension = D | AutoMovieArchetypeQuadrupedBody.Dimension;
  const datum: number = AutoMovieArchetypeQuadrupedFooting.prepare(
    animal.archetype,
    trajectory.footing,
    false,
  )!.landing(
    { x: trajectory.start.x, y: 0, z: trajectory.start.z },
    AutoMovieEngineQuaternion.identity(),
  ).point.y;
  const ride: AutoMovieArchetypeRide.IRide<Affordance, Dimension> =
    readArchetypeOperation(AutoMovieArchetypeQuadruped.ride(
      animal,
      {
        ...trajectory,
        footing: {
          ...trajectory.footing,
          planes: trajectory.footing.planes.map(
            (
              plane: AutoMovieArchetypeQuadrupedFooting.IPlane,
            ): AutoMovieArchetypeQuadrupedFooting.IPlane => ({
              ...plane,
              origin: { ...plane.origin, y: plane.origin.y - datum },
            }),
          ),
        },
      },
      gait,
    ));
  function raise(placement: IAutoMovieTransform): IAutoMovieTransform {
    return {
      ...placement,
      translation: AutoMovieEngineVector3.add(placement.translation, {
        x: 0,
        y: datum,
        z: 0,
      }),
    };
  }
  return {
    ...ride,
    at: (
      seconds: number,
    ): AutoMovieArchetypeRide.ISample<Affordance, Dimension> => {
      const sample: AutoMovieArchetypeRide.ISample<Affordance, Dimension> =
        ride.at(seconds);
      return { ...sample, placement: raise(sample.placement) };
    },
    frame: (id: Affordance, seconds: number): IAutoMovieTransform =>
      raise(ride.frame(id, seconds)),
  };
}
