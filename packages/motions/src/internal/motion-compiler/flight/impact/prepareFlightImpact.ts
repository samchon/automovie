import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreGravity,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../../action-preparation/prepareHumanPart";
import { admitHumanNumericRange } from "../../../human-refusal-diagnostics/admitHumanNumericRange";
import { prepareFlightArc } from "../prepareFlightArc";
import { prepareFlightLand } from "../prepareFlightLand";
import { refuseFlightImpact } from "./refuseFlightImpact";

/**
 * Compose a feet-first launch at a stated velocity with its landing on a fixed
 * level plane.
 *
 * {@link prepareFlightArc} carries the entry shape along the non-spinning
 * ballistic arc from `start` to `time`; {@link prepareFlightLand} absorbs the
 * displayed touchdown on both feet over the target's plane, or the ground
 * under the flight when no target is named.
 *
 * @param context The occurrence's context.
 * @param props The phases, launch, instants, landing part, surface and keys.
 * @returns The impact, or a finding with the usable flight for a launch with
 *   spin, an impulse, a non-foot contact, airborne keys, a touchdown before the
 *   apex, a moving or tilted target, or an infeasible landing.
 */
export function prepareFlightImpact<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IImpact<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const { phases, launch, land, target, keys }: IAutoMovieMotionHumanFlight.IImpact<Instant> = props;
  if (launch.type !== "velocity" || launch.spin !== undefined)
    return refuseFlightImpact("launch", launch.type, "the prepared launch needs a rotation-free velocity");
  if (land !== "feet")
    return refuseFlightImpact("land", land, "the prepared impact needs a two-foot landing");
  if (keys !== undefined && keys.length !== 0)
    return refuseFlightImpact("keys", keys.length, "the prepared impact holds the displayed shape in flight");
  const start: number = phases.time(props.start);
  const time: number = phases.time(props.time);
  const end: number = phases.time(props.end);
  for (const [axis, value, minimum, open] of [
    ["start", start, 0, undefined],
    ["time", time, start, "minimum"],
    ["end", end, time, "minimum"],
  ] as const) {
    const admitted: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(axis, value, {
      kind: "range",
      minimum,
      maximum: phases.end,
      unit: "s",
      ...(open === undefined ? {} : { open }),
    });
    if (!admitted.success) return admitted;
  }
  if (target !== undefined && target.type !== "world")
    return refuseFlightImpact("target", target, "the landing surface needs a fixed world frame", context.offset + time);
  if (target !== undefined) {
    const up: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      target.transform.rotation,
      { x: 0, y: 1, z: 0 },
    );
    if (up.y < Math.cos((AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180))
      return refuseFlightImpact("target", target, "the landing surface needs a level plane", context.offset + time, target.transform.position);
  }
  // The vertical velocity at touchdown, v_y - g (t - t0), must be descending.
  const arrive: number = launch.velocity.y - AutoMovieCoreGravity.STANDARD * (time - start);
  if (arrive >= 0)
    return refuseFlightImpact("time", time, "touchdown must follow the apex", context.offset + time);
  const flown: ReturnType<typeof prepareFlightArc> = prepareFlightArc(context, {
    phases,
    start: props.start,
    end: props.time,
    velocity: launch.velocity,
  });
  if (!flown.success) return flown;
  const air: IAutoMovieMotionHumanPreparedPart = flown.value;
  const landing: ReturnType<typeof prepareFlightLand> = prepareFlightLand(
    {
      ...context,
      beneath: [...(context.beneath ?? []), { ...air, ends: { kind: "airborne" } }],
    },
    phases,
    { time: props.time, end: props.end, feet: "both" },
    "impact",
    target?.transform.position.y ?? 0,
  );
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(flown.warnings ?? []),
    ...(landing.warnings ?? []),
  ];
  const metadata: { warnings?: readonly IAutoMovieMotionError[] } =
    warnings.length === 0 ? {} : { warnings };
  if (!landing.success) return { ...landing, value: air, ...metadata };
  const grounded: IAutoMovieMotionHumanPreparedPart = landing.value;
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: [...air.tracks, ...grounded.tracks],
    contacts: grounded.contacts,
    events: [
      { name: "launched", time: start },
      { name: "landed", time },
    ],
    ends: { kind: "standing" },
    flights: 1,
  });
  return { ...landing, value, ...metadata };
}
