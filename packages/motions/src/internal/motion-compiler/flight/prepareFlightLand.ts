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
import { flightLandingTouchdown } from "../../jump/flightLandingTouchdown";
import { prepareHumanFlightOneFootSupport } from "../../jump/prepareHumanFlightOneFootSupport";
import { refuseFlightLanding } from "../../jump/refuseFlightLanding";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareFlightLandBothFeet } from "./prepareFlightLandBothFeet";
import { prepareFlightLandFoot } from "./prepareFlightLandFoot";

/**
 * Absorb a displayed touchdown on the feet that bear it.
 *
 * The incoming flight's last polynomial gives the touchdown's posture and
 * velocity. {@link prepareLandingDescent} names the source of the absorption that
 * brings it to rest over the planted feet.
 *
 * @param context The performer, with the flight prepared beneath the landing.
 * @param phases The clock that names the touchdown and the rest.
 * @param props The bearing feet, their ground and the depth of the knees.
 * @param path The operand's address, for the findings.
 * @returns The landing, or a finding for a time off the clock, a support that
 *   moves or tilts, a sole off its target, or a landing that has no method yet:
 *   staggered feet, the back or chest, and a support that gives.
 */
export function prepareFlightLand<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanFlight.ILand<Instant>,
  path: string,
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
    on === undefined ? { success: true, value: 0 } : fixedFlightSurface(context, on);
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

  if (feet !== "both") {
    const other: AutoMovieHumanSide = feet === "left" ? "right" : "left";
    const site: IAutoMovieMotionHumanBase.IFootTargets[AutoMovieHumanSide] | undefined =
      target?.[feet];
    if (target?.[other] !== undefined || (site !== undefined && site.type !== "world"))
      return refuseFlightLanding(
        `${path}.props.target`,
        target,
        "only the landing sole can have a fixed world target",
        context.offset + start,
      );
    return withContactWarnings(
      prepareHumanFlightOneFootSupport(context, {
        type: "landing",
        start,
        end,
        clockEnd: phases.end,
        side: feet,
        height: site?.transform.position.y ?? plane,
        ...(on === undefined ? {} : { on }),
        ...(site === undefined ? {} : { target: site.transform }),
        ...(depth === undefined ? {} : { depth }),
      }),
      support,
    );
  }

  const incoming: ReturnType<typeof flightLandingTouchdown> = withContactWarnings(
    flightLandingTouchdown(context, start),
    support,
  );
  if (!incoming.success) return incoming;
  const { posture, velocity }: typeof incoming.value = incoming.value;
  const foot: ReturnType<typeof prepareFlightLandFoot> = prepareFlightLandFoot(
    context,
    { posture, plane, time: start, ...(target === undefined ? {} : { target }) },
    `${path}.props.target`,
  );
  const left: ReturnType<typeof foot> = foot("left");
  if (!left.success) return withContactWarnings(left, incoming);
  const right: ReturnType<typeof foot> = foot("right");
  if (!right.success) return withContactWarnings(right, incoming, left);
  if (Math.abs(left.value.height - right.value.height) > AutoMovieCoreFilmTolerance.SITE)
    return withContactWarnings(
      refuseFlightLanding(
        `${path}.props.target`,
        left.value.height - right.value.height,
        "both soles must touch the same level plane",
        context.offset + start,
      ),
      incoming,
      left,
      right,
    );
  return withContactWarnings(
    prepareFlightLandBothFeet(context, {
      start,
      end,
      clockEnd: phases.end,
      posture,
      velocity,
      feet: { left: left.value, right: right.value },
      ...(on === undefined ? {} : { on }),
      ...(depth === undefined ? {} : { depth }),
    }, path),
    incoming,
    left,
    right,
  );
}
