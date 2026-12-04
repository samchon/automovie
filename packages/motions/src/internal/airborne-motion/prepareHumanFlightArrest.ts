import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";

/**
 * Place the virtual root using the uniform-acceleration stages in AutoMovie
 * eb9a001caed3a263b994c92a27c0cd49d8ac988f,
 * packages/motions/src/reaction/internal/wireArrest.ts.
 */
export function prepareHumanFlightArrest<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IArrest<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, drop, stop }: IAutoMovieMotionHumanFlight.IArrest<Instant> =
    props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  const g: number = AutoMovieEngineGravity.STANDARD;
  const bound: number = props.deceleration ?? 2 * g;
  const hold: number = props.hold ?? 0.4;
  const entry: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(
    start,
  );
  const stopMaximum: number = entry.root.y - drop;
  const room: number = stopMaximum - stop;
  const above: typeof AutoMovieMotionHumanRefusal.Bound.above =
    AutoMovieMotionHumanRefusal.Bound.above;
  above("drop", drop, 0, "m");
  above("deceleration", bound, 0, "m/s²");
  AutoMovieMotionHumanRefusal.Bound.within("hold", hold, 0, Infinity, "s");
  AutoMovieMotionHumanRefusal.Bound.within("stop", stop, 0, Infinity, "m");
  if (room <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stop",
      value: stop,
      feasible: stopMaximum <= 0
        ? null
        : { kind: "range", minimum: 0, maximum: stopMaximum, open: "maximum", unit: "m" },
      reason: "the virtual root has no braking interval left after the drop",
      fix: "set a lower stop or a shorter drop in the animation",
    });

  const speed: number = Math.sqrt(2 * g * drop);
  const braking: number = (g * drop) / room;
  AutoMovieMotionHumanRefusal.Bound.within(
    "deceleration",
    braking,
    0,
    bound,
    "m/s²",
  );
  const caught: number = start + speed / g;
  const stopped: number = caught + speed / braking;
  const lowering: number = stopped + hold;
  above("end", end, lowering, "s");

  const { x, y, z } = entry.root;
  const times: number[] = [start, caught, stopped];
  const coefficients: number[] = [];
  segment(y, 0, -g / 2);
  segment(stopMaximum, -speed, braking / 2);
  if (lowering > stopped) {
    times.push(lowering);
    segment(stop);
  }
  times.push(end);
  // Flash and Hogan (1985), minimum jerk between two stops. Express the
  // quintic in seconds, in the same power basis as the fall and brake.
  const rate: number = 1 / (end - lowering);
  segment(
    stop,
    0,
    0,
    -10 * stop * rate ** 3,
    15 * stop * rate ** 4,
    -6 * stop * rate ** 5,
  );

  const land: number = end / phases.end;
  return prepareHumanPart({
    tracks: [
      {
        type: "root",
        start,
        end,
        position: { times, width: 3, degree: 5, coefficients },
        rotation: prepareHumanCurve({
          type: "rotation",
          keys: [
            { time: start, type: "stop", value: humanPostureHeading(entry) },
          ],
        }),
      },
    ],
    events: [
      { name: "caught", time: caught },
      { name: "stopped", time: stopped },
      { name: "land", time: end },
    ],
    contacts: (["leftFoot", "rightFoot"] as const).map((part) => ({
      part,
      kind: "plant",
      start: land,
      end: land,
      support: { kind: "ground" },
    })),
    ends: { kind: "standing" },
    flights: 1,
  });

  function segment(
    a: number,
    b: number = 0,
    c: number = 0,
    d: number = 0,
    e: number = 0,
    f: number = 0,
  ): void {
    coefficients.push(x, 0, 0, 0, 0, 0, a, b, c, d, e, f, z, 0, 0, 0, 0, 0);
  }
}
