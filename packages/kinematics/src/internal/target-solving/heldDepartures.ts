import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieResolvedPose } from "@automovie/interface";

import { holdsPlace } from "../contact-resting/holdsPlace";
import { departureOf } from "../flight-timing/departureOf";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { holderLink } from "../frame-owners/holderLink";
import type { ITimed } from "../leg-solving/ITimed";
import { blowsAt } from "../strike-resolving/blowsAt";
import type { IHeldDeparture } from "./IHeldDeparture";
import type { ITarget } from "./ITarget";

/**
 * A grip alone can place a load without a goal at release. Its root is then
 * known to the rate solve, so the grip transfers its departure to the holder.
 */
export function heldDepartures(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { statements, second, open, roots }: ITarget,
  pose: IAutoMovieResolvedPose,
): readonly IHeldDeparture[] {
  const { staging, schedule: { seconds } } = timed;
  const held: IHeldDeparture[] = [];
  let blows: ReturnType<typeof blowsAt> | undefined;
  for (const number of statements) {
    const { statement, from, to, frames } = staging.statements[number]!;
    if (statement.type !== "relation" || statement.meet !== "frames" ||
        statement.end?.speed !== undefined || seconds[to] !== second || seconds[from]! >= second) continue;
    for (const frame of frames.slice(0, 2)) {
      if (frame.type !== "fixed" || frame.body < 0) continue;
      const { body } = frame;
      // A grip can open the root for pose fitting without giving it
      // an independent approach. Only the latter supplies its own rate.
      if (staging.bodies[body]!.fixed || roots.includes(body) ||
          !holdsPlace(staging, body, number)) continue;
      const carrier: number = holderLink(staging, body, number)!.body;
      const may = timed.reads.statements[number]!.may;
      if (!open.some((one) => one.body === carrier && may.some((use) =>
        use.body === carrier && ((use.root && one.root) ||
          use.coordinates.some((coordinate) => one.coordinates.includes(coordinate)))))) continue;
      const load: IAutoMovieResolvedPose.IBody | undefined = pose.bodies.find((one) => one.body === body);
      if (!load) continue;
      const departure: ReturnType<typeof departureOf> = departureOf(timed, pieces, body, number, second);
      const flight = departure.value;
      if (!departure.success || flight === null || flight.travelGoal !== undefined ||
          flight.speedTolerance === null) continue;
      blows ??= blowsAt(timed, statements, second, pieces, pose);
      if (blows.some(([a, b]) => a === body || b === body)) continue;
      const angular: IHeldDeparture["velocity"]["angular"] = flight.angular ?? flight.turning;
      const linear: IHeldDeparture["velocity"]["linear"] = speedOfPoint(
        { linear: flight.linear, angular },
        AutoMovieGeometryVector3.subtract(load.root.position, flight.before.centre),
      );
      held.push({ body, carrier, relation: number, velocity: { linear, angular } });
    }
  }
  return held;
}
