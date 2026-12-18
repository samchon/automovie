import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { fixedFlightSurface } from "../../flight/fixedFlightSurface";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { refuseFlightLanding } from "../../jump/refuseFlightLanding";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IFlightLandFeet } from "./IFlightLandFeet";
import { prepareFlightLandFeet } from "./prepareFlightLandFeet";
import { prepareFlightLandFoot } from "./prepareFlightLandFoot";
import { prepareFlightLandTouchdown } from "./prepareFlightLandTouchdown";

/**
 * Absorb a displayed touchdown on the feet that bear it.
 *
 * {@link prepareFlightLandTouchdown} reads the arriving body and
 * {@link prepareFlightLandFeet} names the sources of the absorption that brings it
 * to rest over the planted feet.
 *
 * @param context The performer, with the flight prepared beneath the landing.
 * @param phases The clock that names the touchdown and the rest.
 * @param props The bearing feet, their ground and the depth of the knees.
 * @param path The operand's address, for the findings.
 * @param floor The height of the level ground under the flight when no
 *   surface is named, metres.
 * @returns The landing, or a finding for a time off the clock, a support that
 *   moves or tilts, a sole off its target, or a landing that has no method yet:
 *   staggered feet, the back or chest, and a support that gives.
 */
export function prepareFlightLand<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanFlight.ILand<Instant>,
  path: string,
  floor: number = 0,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { feet = "both", target, on, give, depth }: IAutoMovieMotionHumanFlight.ILand<Instant> =
    props;
  const start: number = phases.time(props.time);
  const end: number = phases.time(props.end);
  const touch: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    `${path}.props.time`,
    start,
    { kind: "range", minimum: 0, maximum: phases.end, unit: "s" },
  );
  if (!touch.success) return touch;
  const rest: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    `${path}.props.end`,
    end,
    { kind: "range", minimum: start, maximum: phases.end, unit: "s", open: "minimum" },
  );
  if (!rest.success) return rest;
  if (give !== undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.props.give`,
      value: give,
      reason: "the compiler has no service for a landing on a support that gives yet",
      fix: "land on a rigid support",
    }, context.offset + start);
  if (feet !== "both" && feet !== "left" && feet !== "right")
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.props.feet`,
      value: feet,
      feasible: { kind: "alternatives", values: ["both", "left", "right"] },
      reason: `the compiler has no service for a landing on "${feet}" yet`,
      fix: "land on one named foot or on both feet together",
    }, context.offset + start);

  const support: ReturnType<typeof fixedFlightSurface> =
    on === undefined ? { success: true, value: floor } : fixedFlightSurface(context, on);
  if (!support.success) return support;
  const plane: number = support.value;
  if (on !== undefined)
    for (const side of ["left", "right"] as const) {
      const site: IAutoMovieMotionHumanBase.IFootTargets[AutoMovieHumanSide] | undefined =
        target?.[side];
      if (
        site?.type === "world" &&
        Math.abs(site.transform.position.y - plane) > AutoMovieCoreFilmTolerance.SITE
      )
        return withContactWarnings(
          refuseFlightLanding(
            `${path}.props.target.${side}`,
            site,
            "the sole target must be on the named landing surface",
            context.offset + start,
          ),
          support,
        );
    }

  const other: AutoMovieHumanSide | undefined =
    feet === "both" ? undefined : feet === "left" ? "right" : "left";
  if (other !== undefined && target?.[other] !== undefined)
    return refuseFlightLanding(
      `${path}.props.target`,
      target,
      "only the landing sole can have a fixed world target",
      context.offset + start,
    );
  if (depth !== undefined) {
    const bent: ReturnType<typeof admitHumanNumericRange> =
      admitHumanNumericRange(`${path}.props.depth`, depth, {
        kind: "range",
        minimum: 0,
        maximum: 130,
        unit: "deg",
      });
    if (!bent.success) return bent;
  }

  const incoming: ReturnType<typeof prepareFlightLandTouchdown> = withContactWarnings(
    prepareFlightLandTouchdown(context, start, feet === "both" ? "flight" : "any"),
    support,
  );
  if (!incoming.success) return incoming;
  const { posture, velocity }: typeof incoming.value = incoming.value;
  const fall: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "incoming descent",
    -velocity.y,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "m/s",
      ...(feet === "both" ? {} : { open: "minimum" }),
    },
  );
  if (!fall.success) return withContactWarnings(fall, incoming);

  const foot: ReturnType<typeof prepareFlightLandFoot> = prepareFlightLandFoot(
    context,
    {
      posture,
      plane,
      time: start,
      ...(target === undefined ? {} : { target }),
      ...(feet === "both"
        ? {}
        : { attitude: AutoMovieCoreFilmTolerance.SITE_ATTITUDE }),
    },
    `${path}.props.target`,
  );
  const placed: IFlightLandFeet["feet"] = {};
  const heights: number[] = [];
  for (const side of feet === "both" ? (["left", "right"] as const) : [feet]) {
    const result: ReturnType<typeof foot> = foot(side);
    if (!result.success) return withContactWarnings(result, incoming);
    placed[side] = result.value;
    heights.push(result.value.height);
  }
  const [ground, second = ground]: number[] = heights;
  if (Math.abs(ground! - second!) > AutoMovieCoreFilmTolerance.SITE)
    return withContactWarnings(
      refuseFlightLanding(
        `${path}.props.target`,
        ground! - second!,
        "both soles must touch the same level plane",
        context.offset + start,
      ),
      incoming,
    );
  return withContactWarnings(
    prepareFlightLandFeet(
      context,
      {
        start,
        end,
        clockEnd: phases.end,
        touchdown: incoming.value,
        feet: placed,
        ground: ground!,
        ...(on === undefined ? {} : { on }),
        ...(depth === undefined ? {} : { depth }),
      },
      path,
    ),
    incoming,
  );
}
