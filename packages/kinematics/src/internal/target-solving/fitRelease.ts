import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import { holdsPlace } from "../contact-resting/holdsPlace";
import { findingsOf } from "../finding-placing/findingsOf";
import { departureOf } from "../flight-timing/departureOf";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { holderLink } from "../frame-owners/holderLink";
import type { ITimed } from "../leg-solving/ITimed";
import { blowsAt } from "../strike-resolving/blowsAt";
import type { IFittedRelease } from "./IFittedRelease";
import type { IPosedTarget } from "./IPosedTarget";
import { heldDepartures } from "./heldDepartures";
import { restateAim } from "./restateAim";

/** A grip ending without an impulse has to deliver the speed of the ensuing flight. */
export function fitRelease(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  target: IPosedTarget,
): IFittedRelease {
  const { statements, second, open, knot } = target;
  const { staging, schedule: { seconds } } = timed;
  let fitted: ITimed = timed;
  let carriers: Set<number> | undefined;
  let blows: ReturnType<typeof blowsAt> | undefined;
  for (const number of statements) {
    const { statement, frames, from, to } = staging.statements[number]!;
    if (statement.type !== "goal" || statement.aim.type !== "frame" ||
        seconds[from] !== second || seconds[to] !== second) continue;
    const frame = frames[1]!;
    if (frame.type !== "fixed" || frame.body < 0 || frame.link !== 0) continue;
    const { body } = frame;
    // A grip that places the load by itself needs no target pose of its own.
    // It still transmits the requested velocity to the holder.
    const release = timed.reads.bodies[body]!.root.find((index) => {
      const one = staging.statements[index]!;
      if (one.statement.type !== "relation" || one.statement.end?.speed !== undefined ||
          seconds[one.to] !== second || seconds[one.from]! >= second ||
          !holdsPlace(staging, body, index)) return false;
      const carrier = holderLink(staging, body, index)!.body;
      return open.some((one) => one.body === carrier && (one.root || one.coordinates.length > 0));
    });
    if (release === undefined) continue;
    blows ??= blowsAt(timed, statements, second, pieces, knot.pose);
    if (blows.some(([a, b]) => a === body || b === body)) continue;
    // A stated speed needs no flight to tell it, but the holder has to deliver it all the same,
    // also where the grip alone leads the load.
    if (statement.aim.velocity?.linear !== undefined) {
      (carriers ??= new Set()).add(holderLink(staging, body, release)!.body);
      continue;
    }
    if (!open.some((one) => one.body === body && one.root)) continue;
    const departure = departureOf(timed, pieces, body, release, second);
    findingsOf(departure).forEach(timed.passes.tell);
    const flight = departure.value;
    if (flight === null || flight.travelGoal !== undefined || flight.speedTolerance === null) continue;
    const placed = frameMotion(timed, pieces, [frames[0]!, frame], second, "left");
    findingsOf(placed).forEach(timed.passes.tell);
    if (!placed.success) continue;
    const point = placed.value[1]!;
    const angular = flight.angular ?? flight.turning;
    const linear = speedOfPoint(
      { linear: flight.linear, angular },
      AutoMovieGeometryVector3.subtract(point.at.position, flight.before.centre),
    );
    const { rates } = relativeMotion(placed.value[0]!, {
      at: point.at, velocity: { angular, linear },
    }).place;
    const speedTolerance = flight.speedTolerance;
    (carriers ??= new Set()).add(holderLink(staging, body, release)!.body);
    fitted = restateAim(fitted, number, ({ aim, in: around }) => ({
      in: around,
      aim: {
        ...aim, speedTolerance,
        velocity: { ...aim.velocity, linear: { x: rates[0]!, y: rates[1]!, z: rates[2]! } },
      },
    }));
  }
  const held: IFittedRelease["held"] = heldDepartures(timed, pieces, target, knot.pose);
  for (const { carrier } of held) (carriers ??= new Set()).add(carrier);
  return { timed: fitted, carriers, held };
}
