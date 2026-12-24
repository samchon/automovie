import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  AutoMovieFacialControlChannel,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";
import type { IMotionFeaturePoint } from "../feature/IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "../feature/IMotionFeaturePromise";

/**
 * What an observer of the film sees of the people in one act.
 *
 * Every instant is an event of the action `act`, of the performer `a` where no other is
 * named. A bound that a reading may miss by comes from the compiler's film tolerances;
 * every other number is one that the act was given.
 */
export namespace actPromises {
  type Instant = IMotionFeatureCase.Instant;
  type Span = IMotionFeatureCase.Span;

  /** A place on somebody's skin. */
  export type Skin = readonly [subject: string, region: AutoMovieHumanoidRegion];

  export const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  export function event(name: string, subject: string = "a"): IMotionFeatureCase.IEvent {
    return { type: "event", subject, action: "act", event: name };
  }

  export function during(from: string, to: string): IMotionFeatureCase.IBetween {
    return { type: "between", from: event(from), to: event(to) };
  }

  export function at(...instants: readonly (string | Exclude<Instant, string>)[]): IMotionFeatureCase.IAt {
    return { type: "at", instants: instants.map((row) => typeof row === "string" ? event(row) : row) };
  }

  /** A second between two events, 0 at the first of them. */
  export function between(from: string, to: string, share: number): IMotionFeatureCase.IShare {
    return { type: "share", from: event(from), to: event(to), share };
  }

  /** The place of a promise: a place on skin, or any point the film shows. */
  export type Place = Skin | IMotionFeaturePoint;

  export function point(place: Place): IMotionFeaturePoint {
    return "type" in place ? place : { type: "region", subject: place[0], region: place[1] };
  }

  /** A point of the world, metres. */
  export function world(x: number, y: number, z: number): IMotionFeaturePoint {
    return { type: "world", point: { x, y, z } };
  }

  export function joint(subject: string, bone: AutoMovieHumanoidBone): IMotionFeaturePoint {
    return { type: "joint", subject, bone };
  }

  /** The rig origin that a mark on the floor places. */
  export function root(subject: string): IMotionFeaturePoint {
    return { type: "root", subject };
  }

  /** A contact place, such as the palm that two joined hands share. */
  export function socket(subject: string, name: AutoMovieHumanoidSocket): IMotionFeaturePoint {
    return { type: "socket", subject, socket: name };
  }

  export function siteOf(prop: string, site: string): IMotionFeaturePoint {
    return { type: "site", prop, site };
  }

  /** Two places touch. */
  export function meets(a: Place, b: Place, span: Span): IMotionFeaturePromise {
    return { type: "meet", a: point(a), b: point(b), during: span };
  }

  /** Two places stand this far apart. */
  export function apart(a: Place, b: Place, span: Span, range: IMotionFeaturePromise.IBodyRange): IMotionFeaturePromise {
    return { type: "apart", a: point(a), b: point(b), during: span, ...range };
  }

  /** Two places keep a stated distance. */
  export function clearance(a: Place, b: Place, span: Span, metres: number): IMotionFeaturePromise {
    return apart(a, b, span, { minimum: metres - Tolerance.FILM_SITE, maximum: metres + Tolerance.FILM_SITE });
  }

  /** One point lies past another by at least these metres, or by a range. */
  export function past(
    place: Place, of: Place, along: IAutoMovieVector3, span: Span, range: number | IMotionFeaturePromise.IBodyRange = 0,
  ): IMotionFeaturePromise {
    return {
      type: "past", point: point(place), of: point(of), along, during: span,
      ...(typeof range === "number" ? { minimum: range } : range),
    };
  }

  /** A place has gone over the floor by exactly these shares of the first performer's lengths since an instant. */
  export function goes(
    place: Place, from: Instant, to: Instant, offset: NonNullable<IMotionFeaturePromise.ITurned["offset"]>,
  ): IMotionFeaturePromise {
    return { type: "turned", point: point(place), to, of: point(place), from, about: { point: point(place), at: from }, degrees: 0, offset };
  }

  /** The line from one place to another goes at least this many degrees toward a direction square to where it lay. */
  export function slants(from: Place, to: Place, along: IAutoMovieVector3, degrees: number, span: Span): IMotionFeaturePromise {
    return {
      type: "past", point: point(to), of: point(from), along, as: "share", during: span,
      minimum: Math.sin(((degrees - Tolerance.FILM_SITE_ATTITUDE) * Math.PI) / 180),
    };
  }

  /** A limb of one performer holds or bears on another performer. */
  export function holds(
    subject: string, part: IMotionFeaturePromise.IContact["part"], other: string, span: Span,
  ): IMotionFeaturePromise {
    return { type: "contact", subject, part, with: other, open: true, during: span };
  }

  export function hand(side: AutoMovieHumanSide): "leftHand" | "rightHand" {
    return side === "left" ? "leftHand" : "rightHand";
  }

  /** The hips go this far over the floor, as they do not for somebody who stands. */
  export function walks(subject: string, from: string, to: string, minimum: number): IMotionFeaturePromise {
    return {
      type: "travel", point: joint(subject, "hips"), measure: "floor", from: event(from), to: event(to), minimum,
    };
  }

  /** Somebody stands over a mark on the floor. */
  export function arrives(subject: string, x: number, z: number, span: Span): IMotionFeaturePromise {
    return { type: "meet", a: root(subject), b: world(x, 0, z), during: span, on: "floor" };
  }

  /** A place comes up by at least a stated height; down where it is negative. */
  export function lifts(place: Place, from: Instant, to: Instant, metres: number): IMotionFeaturePromise {
    return {
      type: "travel", point: point(place), measure: "height", from, to,
      ...(metres < 0 ? { maximum: metres + Tolerance.FILM_SITE } : { minimum: metres - Tolerance.FILM_SITE }),
    };
  }

  /** A joint bends at least this far, or by this much more than at another instant. */
  export function bends(
    subject: string, bone: AutoMovieHumanoidBone, degrees: number, span: Span, since?: Instant,
  ): IMotionFeaturePromise {
    return {
      type: "bend", subject, bone, axis: "flexion", during: span, ...(since === undefined ? {} : { since }),
      ...(degrees < 0 ? { maximum: degrees + Tolerance.FILM_REFINEMENT_ANGLE }
        : { minimum: degrees - Tolerance.FILM_REFINEMENT_ANGLE }),
    };
  }

  /** Both knees bend at least this far. */
  export function crouches(subject: string, degrees: number, span: Span): readonly IMotionFeaturePromise[] {
    return [bends(subject, "leftLowerLeg", degrees, span), bends(subject, "rightLowerLeg", degrees, span)];
  }

  /** The neck stands past the hips along a direction of the floor, as in no quiet stance. */
  export function leansTo(subject: string, along: IAutoMovieVector3, span: Span): IMotionFeaturePromise {
    return past(joint(subject, "neck"), joint(subject, "hips"), along, span, Tolerance.FILM_SITE);
  }

  /** Both feet are off the floor. */
  export function flies(subject: string, span: Span): IMotionFeaturePromise {
    return { type: "height", subject, bones: ["leftFoot", "rightFoot"], during: span, minimum: 0 };
  }

  /** Both feet are on the floor. */
  export function lands(subject: string, span: Span): IMotionFeaturePromise {
    return { type: "height", subject, bones: ["leftFoot", "rightFoot"], during: span, maximum: Tolerance.FILM_SITE };
  }

  /** Both eyes are shut. */
  export function shuts(subject: string, span: Span): readonly IMotionFeaturePromise[] {
    return wears(subject, { eyeBlinkLeft: 1, eyeBlinkRight: 1 }, span);
  }

  export function carries(subject: string, prop: string, span: Span): IMotionFeaturePromise {
    return { type: "custody", subject, prop, during: span };
  }

  /** A bone that looks level in a quiet stance looks down by at least these degrees; up where they are negative. */
  export function tips(subject: string, bone: AutoMovieHumanoidBone, degrees: number, span: Span): IMotionFeaturePromise {
    return {
      type: "aim", subject, bone, at: ZENITH, during: span,
      ...(degrees < 0 ? { maximum: 90 + degrees + Tolerance.FILM_SITE_ATTITUDE }
        : { minimum: 90 + degrees - Tolerance.FILM_SITE_ATTITUDE }),
    };
  }

  /** Both eyes are on a point. */
  export function watches(subject: string, place: Place, span: Span): readonly IMotionFeaturePromise[] {
    return (["leftEye", "rightEye"] as const).map((bone) => ({
      type: "aim", subject, bone, at: point(place), during: span, maximum: Tolerance.FILM_SITE_ATTITUDE,
    }));
  }

  /** A facial channel is shown at least at this weight. */
  export function shows(
    subject: string, channel: AutoMovieFacialControlChannel, weight: number, span: Span,
  ): IMotionFeaturePromise {
    return { type: "show", subject, channel, during: span, minimum: weight - Tolerance.FILM_REFINEMENT };
  }

  /** Every channel of a face is shown at its weight. */
  export function wears(
    subject: string, face: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>, span: Span,
  ): readonly IMotionFeaturePromise[] {
    return (Object.entries(face) as [AutoMovieFacialControlChannel, number][])
      .map(([channel, weight]) => shows(subject, channel, weight, span));
  }

  /**
   * A palm comes down on a place once for each pat and lifts off it once between two of
   * them. A palm that rests fails at the lifts, and one that hovers at the pats.
   */
  export function pats(
    palm: Place, on: Place, from: string, to: string, { count, liftMetres }: { count: number; liftMetres: number },
  ): readonly IMotionFeaturePromise[] {
    const down = Array.from({ length: count + 1 }, (_, i) => between(from, to, i / count));
    const up = Array.from({ length: count }, (_, i) => between(from, to, (i + 0.5) / count));
    return [
      meets(palm, on, at(...down)),
      apart(palm, on, at(...up), { minimum: liftMetres - Tolerance.FILM_SITE }),
    ];
  }

  /**
   * A palm goes round a place: it keeps the radius all the while and stands across the
   * circle after every half turn.
   */
  export function rounds(
    palm: Place, on: Place, from: string, to: string, { radius, turns }: { radius: number; turns: number },
  ): readonly IMotionFeaturePromise[] {
    return [
      clearance(palm, on, during(from, to), radius),
      ...Array.from({ length: 2 * turns }, (_, i): IMotionFeaturePromise => ({
        type: "travel", point: point(palm), from: between(from, to, i / (2 * turns)),
        to: between(from, to, (i + 1) / (2 * turns)), minimum: 2 * (radius - Tolerance.FILM_SITE),
      })),
    ];
  }

  /**
   * A place goes up by these metres and comes back once for each count, down where they are
   * negative. A hand that keeps still fails, and one that strokes another number of times too.
   */
  export function strokes(
    place: Place, from: Instant, to: Instant, count: number, metres: number,
  ): readonly IMotionFeaturePromise[] {
    const share = (value: number): Instant => ({ type: "share", from, to, share: value });
    return Array.from({ length: count }, (_, i) => [
      lifts(place, share(i / count), share((i + 0.5) / count), metres),
      lifts(place, share((i + 0.5) / count), share((i + 1) / count), -metres),
    ]).flat();
  }

  /** The head dips once by at least these degrees, halfway between two events. */
  export function nods(subject: string, from: string, to: string, degrees: number): IMotionFeaturePromise {
    return {
      type: "bend", subject, bone: "head", axis: "flexion", since: event(from), during: at(between(from, to, 0.5)),
      minimum: degrees - Tolerance.FILM_REFINEMENT_ANGLE,
    };
  }

  /** So high above the scene that every bone sees it straight above. */
  const ZENITH: IMotionFeaturePoint = { type: "world", point: { x: 0, y: 1_000_000, z: 0 } };
}
