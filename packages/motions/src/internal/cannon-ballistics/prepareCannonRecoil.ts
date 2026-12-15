import { AutoMovieCoreMotionProfile } from "@automovie/core";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionProp,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionCannon } from "../../templates/cannon/AutoMovieMotionCannon";
import { AutoMovieMotionProp } from "../../primitives/entity/prop/AutoMovieMotionProp";
import { describePropMotionFinding } from "../entity-interaction/prop-motion/describePropMotionFinding";
import { refusePropMotion } from "../entity-interaction/prop-motion/refusePropMotion";
import { holdEntityPlan } from "../nonhuman-transport/holdEntityPlan";

/**
 * Prepare a field gun's closed-form carriage recoil and optional run-up back
 * into battery over `AutoMovieMotionProp.articulate`.
 */
export function prepareCannonRecoil<Link extends string>(
  props: AutoMovieMotionCannon.IRecoilProps<Link>,
): IAutoMovieResult<
  AutoMovieMotionCannon.IRecoilPlan<Link>,
  IAutoMovieMotionProp.IError<AutoMovieMotionCannon.RecoilCause>,
  IAutoMovieMotionEntityPlan<Link> | null
> {
  const { entity, placement, recoil, elevation, runUp }: AutoMovieMotionCannon.IRecoilProps<Link> = props;
  const startTime: number = recoil.profile.start;
  const fallback: IAutoMovieMotionEntityPlan<Link> = holdEntityPlan(
    entity,
    placement,
    startTime,
  );
  const preparedProfile: ReturnType<typeof AutoMovieCoreMotionProfile.prepare> =
    AutoMovieCoreMotionProfile.prepare(recoil.profile);
  if (!preparedProfile.success) {
    return {
      success: false,
      value: fallback,
      errors: preparedProfile.errors.map((source) =>
        describePropMotionFinding(
          entity.id,
          "recoil",
          "track",
          {
            ...source,
            axis: `recoil.profile.${source.path.replace(/^\$input\.?/, "")}`,
            path: `$input.recoil.profile.${source.path.replace(/^\$input\.?/, "")}`,
            feasible: source.feasible ?? null,
            source,
          },
          { filmTime: startTime, point: placement.position },
        ),
      ),
    };
  }
  const recoilPlan: ReturnType<typeof AutoMovieCoreMotionProfile.prepare>["value"] & {} =
    preparedProfile.value;
  const recoilStart: number = recoilPlan.start;
  const recoilEnd: number = recoilPlan.end;
  const recoilFrom: number = recoilPlan.at(recoilStart).value;
  const recoilTo: number = recoilPlan.at(recoilEnd).value;
  const recoilTravel: number = Math.abs(recoilTo - recoilFrom);
  if (!Number.isFinite(recoilEnd)) {
    return refusePropMotion(
      entity.id,
      "recoil",
      fallback,
      "track",
      {
        axis: "recoil.profile",
        value: recoilEnd,
        feasible: null,
        reason: "cannon recoil requires a finite settling profile",
        fix: "supply the field gun's braked recoil track",
      },
      { filmTime: recoilStart, point: placement.position },
    );
  }
  const tracks: IAutoMovieMotionProp.ITrack<Link>[] = [recoil];
  if (runUp !== undefined) {
    if (runUp.start < recoilEnd) {
      return refusePropMotion(
        entity.id,
        "recoil",
        fallback,
        "runUp",
        {
          axis: "runUp.start",
          value: runUp.start,
          feasible: {
            kind: "range",
            minimum: recoilEnd,
            maximum: null,
            unit: "s",
          },
          reason: `run-up begins at ${runUp.start} s before recoil finishes at ${recoilEnd} s`,
          fix: "start the run-up at or after recoilEnd",
        },
        { filmTime: runUp.start, point: placement.position },
      );
    }
    if (runUp.end <= runUp.start) {
      return refusePropMotion(
        entity.id,
        "recoil",
        fallback,
        "runUp",
        {
          axis: "runUp.end",
          value: runUp.end,
          feasible: {
            kind: "range",
            minimum: runUp.start,
            maximum: null,
            open: "minimum",
            unit: "s",
          },
          reason: "run-up end must follow run-up start",
          fix: "supply runUp.end strictly after runUp.start",
        },
        { filmTime: runUp.end, point: placement.position },
      );
    }
    tracks.push({
      link: recoil.link,
      profile: {
        type: "minimum-jerk",
        from: recoilTo,
        to: recoilFrom,
        start: runUp.start,
        end: runUp.end,
      },
    });
    if (runUp.wheels !== undefined) {
      if (runUp.wheels.diameter <= 0) {
        return refusePropMotion(
          entity.id,
          "recoil",
          fallback,
          "runUp",
          {
            axis: "runUp.wheels.diameter",
            value: runUp.wheels.diameter,
            feasible: {
              kind: "range",
              minimum: 0,
              maximum: null,
              open: "minimum",
              unit: "m",
            },
            reason: "wheel diameter must be positive",
            fix: "supply the carriage's positive wheel diameter in metres",
          },
          { filmTime: runUp.start, point: placement.position },
        );
      }
      if (recoilTravel > 0) {
        const rollDegrees: number =
          (recoilTravel / (Math.PI * runUp.wheels.diameter)) * 360;
        tracks.push(
          {
            link: runUp.wheels.left,
            profile: {
              type: "minimum-jerk",
              from: 0,
              to: rollDegrees,
              start: runUp.start,
              end: runUp.end,
            },
          },
          {
            link: runUp.wheels.right,
            profile: {
              type: "minimum-jerk",
              from: 0,
              to: rollDegrees,
              start: runUp.start,
              end: runUp.end,
            },
          },
        );
      }
    }
  }
  if (elevation !== undefined) {
    const holdEnd: number = Math.max(recoilEnd, runUp?.end ?? recoilEnd);
    tracks.push({
      link: elevation.link,
      profile: {
        type: "minimum-jerk",
        from: elevation.angle,
        to: elevation.angle,
        start: recoilStart,
        end: holdEnd > recoilStart ? holdEnd : recoilStart + 1e-3,
      },
    });
  }
  const articulated: IAutoMovieMotionProp.IArticulateResult<Link> =
    AutoMovieMotionProp.articulate({
      entity,
      placement,
      tracks,
    });
  if (!articulated.success) {
    return articulated;
  }
  const basePlan: IAutoMovieMotionEntityPlan<Link> = articulated.value;
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [
    ...basePlan.instants,
    { name: "fire", time: recoilStart },
    { name: "recoilEnd", time: recoilEnd },
    ...(runUp === undefined
      ? []
      : [
          { name: "runUpStart", time: runUp.start },
          { name: "inBattery", time: runUp.end },
        ]),
  ].sort(
    (
      a: IAutoMovieMotionEntityPlan.IInstant,
      b: IAutoMovieMotionEntityPlan.IInstant,
    ): number => a.time - b.time,
  );
  return {
    success: true,
    value: {
      ...basePlan,
      instants,
      recoilEnd,
      recoilTravel,
      runUpEnd: runUp === undefined ? null : runUp.end,
    },
  };
}
