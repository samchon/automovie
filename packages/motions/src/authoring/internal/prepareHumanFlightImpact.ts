import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFlightTakeoffLanding } from "./prepareHumanFlightTakeoffLanding";

/** Compose the neutral feet-first animated launch and its fixed-plane landing. */
export function prepareHumanFlightImpact<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IImpact<Instant>,
  prepareArc: (context: IAutoMovieMotionHumanActionContext, props: IAutoMovieMotionHumanFlight.IArc<Instant>) => IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, launch, land, target, keys }: IAutoMovieMotionHumanFlight.IImpact<Instant> = props;
  if (launch.type !== "velocity" || launch.spin !== undefined)
    throw refuse("launch", launch.type, "the prepared launch needs a rotation-free velocity");
  if (land !== "feet") throw refuse("land", land, "the prepared impact needs a two-foot landing");
  if (keys !== undefined && keys.length !== 0)
    throw refuse("keys", keys.length, "the prepared impact holds the displayed shape in flight");
  const start: number = phases.time(props.start);
  const time: number = phases.time(props.time);
  const end: number = phases.time(props.end);
  const { within } = AutoMovieMotionHumanRefusal.Bound;
  within("start", start, 0, phases.end, "s");
  within("time", time, start, phases.end, "s", "minimum");
  within("end", end, time, phases.end, "s", "minimum");
  if (target !== undefined && target.type !== "world")
    throw refuse("target", target, "the landing surface needs a fixed world frame");
  if (target !== undefined) {
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      target.transform.rotation,
      { x: 0, y: 1, z: 0 },
    );
    if (up.y < Math.cos((AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180))
      throw refuse("target", target, "the landing surface needs a level plane");
  }
  const arrive: number = launch.velocity.y - AutoMovieEngineGravity.STANDARD * (time - start);
  if (arrive >= 0) throw refuse("time", time, "touchdown must follow the apex");
  const air: IAutoMovieMotionHumanPreparedPart = prepareArc(context, {
    phases,
    start: props.start,
    end: props.time,
    velocity: launch.velocity,
  });
  const grounded: IAutoMovieMotionHumanPreparedPart = prepareHumanFlightTakeoffLanding.prepareHumanFlightLanding(
    {
      ...context,
      beneath: [
        ...(context.beneath ?? []),
        { ...air, ends: { kind: "airborne" } },
      ],
    },
    { phases, time: props.time, end: props.end, feet: "both" },
    target?.transform.position.y ?? 0,
  );
  return prepareHumanPart({
    tracks: [...air.tracks, ...grounded.tracks],
    contacts: grounded.contacts,
    events: [
      { name: "launched", time: start },
      { name: "landed", time },
    ],
    ends: { kind: "standing" },
    flights: 1,
  });
}

function refuse(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: axis === "target" ? "reach" : "parameter",
    axis,
    value,
    reason,
    fix: "author a velocity-only animated launch and a descending two-foot touchdown on a horizontal plane",
  });
}
