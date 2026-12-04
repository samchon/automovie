import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionBallistic,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { joinHumanParts } from "../../internal/part-composition/joinHumanParts";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFlightDiveLineup } from "./prepareHumanFlightDiveLineup";
import { prepareHumanFlightFeetFirstWaterEntry } from "../../internal/airborne-motion/prepareHumanFlightFeetFirstWaterEntry";
import { prepareHumanFlightWaterImmersion } from "./prepareHumanFlightWaterImmersion";

/** Bind both display stages to the same measured foot crossing and placed line-up. */
export function prepareHumanFlightFeetFirstImmersion(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IFeetFirstWaterEntry,
  resolveSupportHeight: () => number,
): IAutoMovieMotionHumanFlight.IPreparedFeetFirstWaterEntry {
  const { release } = props;
  const { entry, takeoff, certifyLineup, highestGap, admitPatch } =
    measureHumanFlightFeetFirstImmersion(context, props, resolveSupportHeight);
  const rootFromHips: IAutoMovieVector3 =
    AutoMovieEngineVector3.subtract(entry.posture.root, entry.hips);
  const placeLineup: ReturnType<typeof prepareHumanFlightDiveLineup.prepareHumanFlightMeasuredLineup> =
    prepareHumanFlightDiveLineup.prepareHumanFlightMeasuredLineup(
      context.body,
      {
        release,
        takeoff,
        shape: entry.posture,
        hipsAt: entry.hipsAt,
        entryTime: entry.time,
        finalOffset: rootFromHips,
      },
      certifyLineup,
    );

  return { entry, prepareImmersion };

  function prepareImmersion<Instant extends string>(
    props: IAutoMovieMotionHumanFlight.IFeetFirstWaterImmersion<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { phases, keys } = props;
    const start: number = phases.time(props.start);
    const stop: number = phases.time(props.stop);
    const startHips: IAutoMovieVector3 = entry.hipsAt(start);
    const dry: IAutoMovieMotionHumanPreparedPart = placeLineup(
      start,
      keys?.map(({ time, posture }) => ({ time: phases.time(time), posture })),
      startHips,
    );
    const wet: IAutoMovieMotionHumanPreparedPart =
      prepareHumanFlightWaterImmersion.prepareHumanFlightMeasuredImmersion(
        release,
        entry,
        { start, stop, end: phases.end },
        { highestGap, startHips, rootFromHips, admitStop: admitPatch },
      );
    return joinHumanParts([dry, wet]);
  }
}

/** Bind the marker measurement to one constant-gravity path on the action clock. */
function measureHumanFlightFeetFirstImmersion(
  context: IAutoMovieMotionHumanActionContext,
  props: Parameters<typeof prepareHumanFlightFeetFirstWaterEntry>[1],
  resolveSupportHeight: () => number,
): ReturnType<typeof prepareHumanFlightFeetFirstWaterEntry> {
  const { support } = props;
  const frame = support.kind === "ground" ? support.frame : undefined;
  if (frame !== undefined) {
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      UP,
    );
    if (normal.y < Math.cos((AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180))
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "support",
        value: normal.y,
        reason: "a feet-first flight requires a level launch surface",
        fix: "use an upward-facing horizontal bearing frame",
      });
  }
  const measured: ReturnType<typeof prepareHumanFlightFeetFirstWaterEntry> =
    prepareHumanFlightFeetFirstWaterEntry(
      context,
      props,
      frame?.position.y ?? resolveSupportHeight(),
      preparePath,
    );
  const gap: number = measured.entry.point.y - props.water.height;
  if (Math.abs(gap) > AutoMovieEngineFilmTolerance.REFINEMENT)
    throw unreachable(gap);
  return measured;
}

/** Solve the gate in local height, then sample its contact on the placed clock. */
function preparePath(
  release: number,
  origin: IAutoMovieVector3,
  drop: number,
  velocity: IAutoMovieVector3,
  acceleration: number,
): ReturnType<Parameters<typeof prepareHumanFlightFeetFirstWaterEntry>[3]> {
  const gravity: IAutoMovieVector3 = { x: 0, y: -acceleration, z: 0 };
  const duration: number | null = AutoMovieEngineMotionBallistic.prepareGate(
    gravity,
    0,
    {
      centre: { x: 0, y: -drop, z: 0 },
      normal: { x: 0, y: -1, z: 0 },
      radius: Infinity,
    },
    Infinity,
  )(ZERO, { x: 0, y: velocity.y, z: 0 });
  if (duration === null) throw unreachable(drop);
  const time: number = release + duration;
  if (!(time > release && time < Infinity)) throw unreachable(time);
  const leg: ReturnType<typeof AutoMovieEngineMotionBallistic.prepareFlight> =
    AutoMovieEngineMotionBallistic.prepareFlight({
      projectile: { origin, velocity, gravity },
      radius: 0,
      scope: { start: release, end: time },
    });
  if (!leg.success) throw unreachable(leg.value);
  const at: AutoMovieEngineMotionBallistic.IFlightLeg["at"] = leg.value.at;
  const hit: AutoMovieEngineMotionBallistic.IFlightLegState = at(
    time - release,
  );
  if (hit.velocity.y >= 0) throw unreachable(hit.velocity.y);
  return {
    time,
    hips: hit.position,
    velocity: hit.velocity,
    hipsAt: (t: number): IAutoMovieVector3 =>
      t === time ? hit.position : at(t - release).position,
  };
}

function unreachable(value: unknown): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "water",
    value,
    reason: "the leading foot needs a representable descending water crossing",
    fix: "place the launch and water so the foot crosses on the descending path",
  });
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
