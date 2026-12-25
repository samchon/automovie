import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRigMass,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsImpact } from "@automovie/physics";

import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { departureOf } from "../flight-timing/departureOf";
import { rigidFrame } from "../frame-moving/rigidFrame";
import type { ITimed } from "../leg-solving/ITimed";
import type { IPushed } from "./IPushed";
import type { IStrike } from "./IStrike";
import { strikesOf } from "./strikesOf";

/**
 * Tell which push a strike has to give so that what it strikes leaves as it is stated, and along which
 * normal it can give that push.
 *
 * It is `null` when the statement strikes nothing, or when nothing states what the struck body does
 * then. A push along the normal goes through the centre and turns nothing. For a ball that shall
 * change its turning the normal is turned so far that friction gives the rest.
 *
 * @param pieces The movement in which the struck body is finished, or has its first way.
 * @param statement Number of the statement of the contact.
 */
export function pushOfStrike(
  timed: ITimed,
  { pieces }: { readonly pieces: readonly IAutoMovieResolvedPieces[] },
  statement: number,
): IAutoMovieStagingResult<IPushed | null, IPushed | null> {
  const { staging, schedule: { seconds } } = timed;
  const strike: IStrike | undefined = strikesOf(timed, statement).find(
    ({ kind }) => kind !== "end" && kind !== "touch",
  );
  if (strike === undefined || strike.b.body === -1 || !strike.answers[1])
    return { success: true, value: null };
  const { b: { body }, second } = strike;
  if (staging.bodies[body]!.fixed) return { success: true, value: null };
  const leaves: ReturnType<typeof departureOf> = departureOf(
    timed,
    pieces,
    body,
    statement,
    second,
  );
  if (!leaves.value) return answerWith(null, findingsOf(leaves));
  const { before: { mass, centre, velocity }, turning, linear, angular } = leaves.value;
  const push: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.subtract(linear, velocity),
    mass,
  );
  const size: number = AutoMovieGeometryVector3.length(push);
  const tolerance: number = Math.min(staging.staging.tolerance.distance, ...staging.statements.flatMap((
    { statement: goal, frames, from },
  ) =>
    goal.type === "goal" && goal.aim.type === "frame" && goal.aim.speedTolerance !== undefined && seconds[from] === second && rigidFrame(frames[1]!)?.body === body
      ? [goal.aim.speedTolerance] : []));
  // It goes on as it does already, so whatever comes there gives it nothing.
  if (size <= mass * tolerance) return answerWith(null, findingsOf(leaves));
  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    push,
    1 / size,
  );
  const straight: ITouched = { normal: along, at: centre };
  const touched: ITouched = angular === null
    ? straight
    : turned(straight, AutoMovieGeometryVector3.subtract(angular, turning));
  return answerWith(
    { push, ...touched, mass, angular, tolerance },
    findingsOf(leaves),
  );

  /** The touch at which friction turns a ball as wanted, or that of the push itself for any other body. */
  function turned(given: ITouched, change: IAutoMovieVector3): ITouched {
    const { links: [link, another] } = staging.bodies[body]!.rig.rig;
    const solid = link?.solids[0];
    if (link === undefined || another !== undefined || solid?.kind !== "sphere")
      return given;
    const own: IAutoMovieRigMass = AutoMoviePhysicsImpact.weigh(link);
    const { cross, add, addScaled, length, scale } = AutoMovieGeometryVector3;
    const amount: number = length(change);
    const sine: number = (own.moments.x *
      amount *
      AutoMovieGeometryMath.radians(1)) /
      (solid.radius *
      size);
    // More than the whole push cannot go sideways, and the impact then tells what is missing.
    if (amount === 0 || sine >= 1) return given;
    const axis: IAutoMovieVector3 = scale(change, 1 / amount);
    const normal: IAutoMovieVector3 = add(
      scale(along, Math.sqrt(1 - sine * sine)),
      scale(cross(axis, along), sine),
    );
    return { normal, at: addScaled(centre, normal, -solid.radius) };
  }
}

/** A normal, with the place at which a push there acts. */
type ITouched = Pick<IPushed, "normal" | "at">;
