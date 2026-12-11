import {
  AutoMovieEngineMotionBallistic,
} from "@automovie/engine";

import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import { ZERO } from "../../reference-frames/ZERO";
import type { IFractureSupport } from "./IFractureSupport";
import { checkFractureFloor } from "./checkFractureFloor";
import { describePropMotionFinding } from "./describePropMotionFinding";
import { prepareFractureLeg } from "./prepareFractureLeg";
import { prepareFractureSupport } from "./prepareFractureSupport";
import { refusePropMotion } from "./refusePropMotion";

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
): AutoMovieMotionProp.IFractureResult<AutoMovieMotionProp.IFractureFallPlan, AutoMovieMotionProp.FractureFallCause> {
  const prepared: ReturnType<typeof prepareFractureSupport> =
    prepareFractureSupport(props);
  if (!prepared.success)
    return refusePropMotion("", "fractureFall", null, prepared.type, prepared, { filmTime: props.source.instant.time });
  const { instant, scope, shards, floor, frame }: IFractureSupport = prepared.value;
  const { start, end }: typeof scope = scope;
  const held: AutoMovieMotionProp.IFractureFallPlan = {
    instant, end: start, at: (t: number) => t < start ? null : { frame, shards, velocity: ZERO },
  };
  const flight: ReturnType<typeof prepareFractureLeg> = prepareFractureLeg(
    prepared.value,
    ZERO,
  );
  if (!flight.success)
    return { success: false, value: held, errors: flight.errors.map((error) =>
      describePropMotionFinding("", "fractureFall", error.cause, error, { filmTime: start, point: frame.position })) };
  const clear: ReturnType<typeof checkFractureFloor> = checkFractureFloor(
    flight.value,
    floor,
  );
  if (!clear.success)
    return { success: false, value: held, errors: clear.errors.map((error) =>
      describePropMotionFinding("", "fractureFall", error.cause, error, { filmTime: start, point: frame.position })) };
  const stop: number = clear.value === null ? end : start + clear.value.time;
  const elapsedLimit: number = clear.value?.time ?? flight.value.interval.end;
  const value: AutoMovieMotionProp.IFractureFallPlan = {
    instant,
    end: stop,
    at: (t: number): AutoMovieMotionProp.IFractureFallPlacement | null => {
      if (t < start) return null;
      const {
        position,
        rotation,
        velocity,
      }: AutoMovieEngineMotionBallistic.IFlightLegState = flight.value.at(
        t >= stop ? elapsedLimit : t - start,
      );
      return { frame: { position, rotation: rotation! }, shards, velocity: t > stop ? ZERO : velocity };
    },
  };
  return clear.value === null ? { success: true, value }
    : refusePropMotion("", "fractureFall", value, "floor", {
        axis: "floor", value: stop, feasible: null,
        fix: "Start clear of the floor and end the fall by its first contact.",
      }, { filmTime: stop, point: { ...clear.value.witness.point, y: props.floor } });
}
