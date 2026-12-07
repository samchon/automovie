import {
  AutoMovieEngineMotionBallistic,
  AutoMovieEnginePhysicalProjectile,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import { ZERO } from "../../reference-frames/ZERO";
import type { IFractureSupport } from "./IFractureSupport";
import { checkFractureFloor } from "./checkFractureFloor";
import { prepareFractureLeg } from "./prepareFractureLeg";
import { prepareFractureSupport } from "./prepareFractureSupport";

/**
 * Drop the staged pieces vertically from the fracture cue.
 *
 * All pieces start at the displayed fracture pose, from rest, with their
 * rotations fixed. They share the same displacement under standard gravity,
 * so their local arrangement stays fixed. The lowest rotated vertex must
 * clear the level floor from release until `end`. It may touch the floor
 * at `end`; any further descent or response needs its own action.
 *
 * @param props The prepared fracture, the film-second end and the floor height.
 * @returns The fall reader or a typed source, span, floor or Engine refusal.
 * @see AutoMovieEngineMotionBallistic.prepareFlight
 * @see AutoMovieEnginePhysicalProjectile.firstPlaneContact
 * @evidence contracts/development/common.md#meaningful-documentation Names the film clock, from-rest release, fixed orientation, floor and endpoint behavior.
 * @evidence contracts/development/implementation.md#principled-implementation Common vertical translation preserves geometry and its lowest rotated offset. The Engine's half-open plane query certifies the interval.
 * @evidence contracts/development/implementation.md#efficient-algorithms Preparation reads one capture, reduces its vertices once and prepares one leg; sampling only reads that leg and returns shared meshes.
 */
export function fractureFall(
  props: AutoMovieMotionProp.IFractureFall,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieMotionProp.IFractureFallPlan>
  | IAutoMovieEngineRefusal<
      | "source"
      | "floor"
      | AutoMovieEngineMotionBallistic.FlightLegRefusal
      | AutoMovieEnginePhysicalProjectile.PlaneContactRefusal
    > {
  const prepared: ReturnType<typeof prepareFractureSupport> =
    prepareFractureSupport(props);
  if (!prepared.success) return prepared;
  const { instant, scope, shards, floor }: IFractureSupport = prepared.value;
  const { start, end }: typeof scope = scope;
  const flight: ReturnType<typeof prepareFractureLeg> = prepareFractureLeg(
    prepared.value,
    ZERO,
  );
  if (!flight.success) return flight;
  const clear: ReturnType<typeof checkFractureFloor> = checkFractureFloor(
    flight.value,
    floor,
  );
  if (!clear.success) return clear;
  return {
    success: true,
    value: {
      instant,
      end,
      at: (t: number): AutoMovieMotionProp.IFractureFallPlacement | null => {
        if (t < start) return null;
        const {
          position,
          rotation,
          velocity,
        }: AutoMovieEngineMotionBallistic.IFlightLegState = flight.value.at(
          t > end ? Infinity : t - start,
        );
        return { frame: { position, rotation: rotation! }, shards, velocity };
      },
    },
  };
}
