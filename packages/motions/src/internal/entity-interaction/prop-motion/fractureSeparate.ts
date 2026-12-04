import {
  AutoMovieEngineMotionBallistic,
  AutoMovieEnginePhysicalProjectile,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";
import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import type { IFractureSupport } from "./IFractureSupport";
import { checkFractureFloor } from "./checkFractureFloor";
import { prepareFractureLeg } from "./prepareFractureLeg";
import { prepareFractureSupport } from "./prepareFractureSupport";

/**
 * Send the staged pieces along separately authored horizontal paths.
 *
 * Each piece starts at the captured fracture pose with its own horizontal
 * rate and zero vertical rate. Standard gravity acts with fixed attitudes
 * through `end`. The level floor must stay clear until then. Read the
 * incoming rates at `end` and the held poses afterward. Choose outgoing
 * rates that separate the pieces. The floor is the sole collider checked.
 *
 * @param props The prepared fracture, the film span, floor and world rates.
 * @returns The piece trajectories or a typed source, span, floor, rate count or Engine refusal.
 * @see AutoMovieEngineMotionBallistic.prepareFlight
 * @see AutoMovieEnginePhysicalProjectile.firstPlaneContact
 */
export function fractureSeparate(
  props: AutoMovieMotionProp.IFractureSeparation,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieMotionProp.IFractureSeparationPlan>
  | IAutoMovieEngineRefusal<
      | "source"
      | "floor"
      | "velocity-count"
      | AutoMovieEngineMotionBallistic.FlightLegRefusal
      | AutoMovieEnginePhysicalProjectile.PlaneContactRefusal
    > {
  const prepared: ReturnType<typeof prepareFractureSupport> =
    prepareFractureSupport(props);
  if (!prepared.success) return prepared;
  const { instant, scope, shards, floor }: IFractureSupport = prepared.value;
  const { start, end }: typeof scope = scope;
  const { velocities }: AutoMovieMotionProp.IFractureSeparation = props;
  if (velocities.length !== shards.length)
    return {
      success: false,
      type: "velocity-count",
      axis: "velocities.length",
      value: velocities.length,
      feasible: {
        type: "range",
        minimum: shards.length,
        maximum: shards.length,
        unit: "",
      },
      fix: "Give one horizontal world rate per fracture site, in site order.",
    };

  const flights: AutoMovieEngineMotionBallistic.IFlightLeg[] = [];
  for (const { x, z } of velocities) {
    const flight: ReturnType<typeof prepareFractureLeg> = prepareFractureLeg(
      prepared.value,
      { x, y: 0, z },
    );
    if (!flight.success) return flight;
    flights.push(flight.value);
  }
  const clear: ReturnType<typeof checkFractureFloor> = checkFractureFloor(
    flights[0]!,
    floor,
  );
  if (!clear.success) return clear;
  return {
    success: true,
    value: {
      instant,
      end,
      at: (t: number): readonly AutoMovieMotionProp.IFracturePiecePlacement[] | null => {
        if (t < start) return null;
        const elapsed: number = t > end ? Infinity : t - start;
        return flights.map(
          (
            flight: AutoMovieEngineMotionBallistic.IFlightLeg,
            index: number,
          ): AutoMovieMotionProp.IFracturePiecePlacement => {
            const {
              position,
              rotation,
              velocity,
            }: AutoMovieEngineMotionBallistic.IFlightLegState =
              flight.at(elapsed);
            return {
              frame: { position, rotation: rotation! },
              shard: shards[index]!,
              velocity,
            };
          },
        );
      },
    },
  };
}
