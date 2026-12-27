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
 * @param source The strike, or its statement number when planning the approach.
 */
export function pushOfStrike(
  timed: ITimed,
  { pieces }: { readonly pieces: readonly IAutoMovieResolvedPieces[] },
  source: number | IStrike,
): IAutoMovieStagingResult<IPushed | null, IPushed | null> {
  const { staging }: ITimed = timed;
  const strike: IStrike | undefined = typeof source === "number"
    ? strikesOf(timed, source).find(
        ({ kind }: IStrike): boolean => kind !== "end" && kind !== "touch",
      )
    : source;
  if (strike === undefined || strike.kind === "end" || strike.kind === "touch" ||
    strike.b.body === -1 || !strike.answers[1])
    return { success: true, value: null };
  const { b: { body }, second, statement }: IStrike = strike;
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
  const { speedTolerance: tolerance, turnTolerance } = leaves.value;
  const { travelGoal, turnGoal } = leaves.value;
  const goals = {
    ...(travelGoal !== undefined && { travelGoal }),
    ...(turnGoal !== undefined && { turnGoal }),
  };
  // Even a wish to stay at rest can conflict with the actual impulse. It supplies no direction.
  if (size === 0)
    return answerWith(
      { ...goals, push, normal: null, at: centre, mass, angular, tolerance, turnTolerance },
      findingsOf(leaves),
    );
  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    push,
    1 / size,
  );
  const straight: ITouched = { normal: along, at: centre };
  const touched: ITouched = angular === null
    ? straight
    : turned(straight, AutoMovieGeometryVector3.subtract(angular, turning));
  return answerWith(
    { ...goals, push, ...touched, mass, angular, tolerance, turnTolerance },
    findingsOf(leaves),
  );

  /** The touch at which friction turns a ball as wanted, or that of the push itself for any other body. */
  function turned(given: ITouched, change: IAutoMovieVector3): ITouched {
    const { links: [link, another] } = staging.bodies[body]!.rig.rig;
    const solid = link?.solids[0];
    if (link === undefined || another !== undefined || link.solids.length !== 1 ||
      link.contents?.length || solid?.kind !== "sphere")
      return given;
    const own: IAutoMovieRigMass = AutoMoviePhysicsImpact.weigh(link);
    // Only a sphere centred on its mass and with isotropic inertia has
    // the same lever and scalar moment in every world direction.
    const { moments, products } = own;
    if (!AutoMovieGeometryVector3.equals(own.centre, solid.transform.position) ||
      moments.x !== moments.y || moments.x !== moments.z ||
      products.x !== 0 || products.y !== 0 || products.z !== 0) return given;
    const { cross, add, addScaled, dot, scale } = AutoMovieGeometryVector3;
    // (-R n) cross J can supply only the change perpendicular to J.
    // Its component along J is left for the comparison after the impact.
    const tangent = scale(
      cross(change, along),
      own.moments.x * AutoMovieGeometryMath.radians(1) / (solid.radius * size),
    );
    const squared = dot(tangent, tangent);
    const normal = squared < 1
      ? add(scale(along, Math.sqrt(1 - squared)), tangent)
      : along;
    return { normal, at: addScaled(centre, normal, -solid.radius) };
  }
}

/** A normal, with the place at which a push there acts. */
type ITouched = Pick<IPushed, "normal" | "at">;
