import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRigMass,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { ICurveSpread } from "../motion-measuring/ICurveSpread";
import type { IGroupLoad } from "../motion-measuring/IGroupLoad";
import type { IMovedBody } from "../motion-measuring/IMovedBody";
import type { IMovementCurves } from "../motion-measuring/IMovementCurves";
import type { IMovingFrame } from "../motion-measuring/IMovingFrame";
import type { IWrenchSpread } from "../motion-measuring/IWrenchSpread";
import { SPREAD_ROUNDING } from "../motion-measuring/SPREAD_ROUNDING";
import { curveSpread } from "../motion-measuring/curveSpread";
import { curveState } from "../motion-measuring/curveState";
import { moveBodies } from "../motion-measuring/moveBodies";
import { shiftMoving } from "../motion-measuring/shiftMoving";
import { spreadProduct } from "../motion-measuring/spreadProduct";
import { spreadTimes } from "../motion-measuring/spreadTimes";
import { weighBody } from "../motion-measuring/weighBody";
import { weighGroup } from "../motion-measuring/weighGroup";
import type { IBearingReader } from "./IBearingReader";
import type { IContactMotion } from "./IContactMotion";
import type { IMassLoad } from "./IMassLoad";
import type { IMovingContact } from "./IMovingContact";
import type { IRelationSide } from "./IRelationSide";
import { attachedLinks } from "./attachedLinks";
import { bearWeight } from "./bearWeight";
import { covers } from "./covers";
import { declaredMasses } from "./declaredMasses";
import { placeContactAt } from "./placeContactAt";
import { steadyCurve } from "./steadyCurve";
import { steadyMovement } from "./steadyMovement";
import { takeRelationSide } from "./takeRelationSide";
import { viewMovement } from "./viewMovement";

/** Greatest turn of a carrier for which the tangent of a sum has the bound below, radians. */
const TURN: number = 1;

/**
 * Prepare to prove that contacts bear some bodies at every second of an interval.
 *
 * The curves over the interval bound how far the load can be from that in its middle, and the contacts are asked for
 * all these loads at once. Contacts that go with one link are asked in the frame of that link, where they rest. How
 * that frame shifts and turns then counts to what bounds the load. An even speed of it changes no force, so it is
 * taken out before.
 *
 * Contacts that change their outline have no proof. Neither have those that turn an axle, nor any while the load
 * that they are stated to take changes or while they slide, except under a thing that something else moves, whose
 * weight alone they bear. A vessel changes its mass with a coordinate, which nothing bounds here.
 *
 * @returns `undefined` where no interval can have a proof. The proof answers `false` where the bound does not tell,
 *   which is no proof of the opposite, and `null` where no shorter interval inside would tell either.
 */
export function prepareLoadProof(
  { staging, pieces, bodies, contacts, applied, moved, margin, bearerOf }: IProps,
): ((interval: IAutoMovieMotionInterval) => boolean | null) | undefined {
  const { gravity } = staging.staging;
  const fall: number = AutoMovieGeometryVector3.length(gravity);
  if (moved && fall === 0) return undefined;
  for (const body of bodies) {
    const { rig } = staging.bodies[body]!.rig;
    if (rig.loose?.length || rig.links.some(({ contents }) => contents?.length)) return undefined;
  }
  const carriers: Carrier[] = [];
  let stands: boolean = false;
  const loads: IAutoMovieStagedCurve[] = [];
  for (const { moves, patches, load, passes, at } of contacts) {
    if (patches || (!moved && passes)) return undefined;
    if (load && (!moved || at.share !== null)) {
      if (!holdsSomewhere(load)) return undefined;
      loads.push(load);
    }
    const carrier: Carrier | null | undefined = moves ? carrierOf(staging, pieces, moves) : null;
    if (carrier === undefined) return undefined;
    if (!carrier) stands = true;
    else if (!carriers.some((one) => isSame(one, carrier))) carriers.push(carrier);
  }
  const seen: ReadonlySet<number> = new Set([
    ...bodies, ...carriers.flatMap((one) => (one.type === "link" ? [one.body] : [])),
  ]);
  let view: ReturnType<typeof viewMovement> = null;
  // The admission above excludes vessels. Only the declarations are fixed.
  // Link releases and the frames of each new interval still determine the load.
  const declared = new Map<number, ReturnType<typeof declaredMasses>>();
  const massesOf = (body: number): ReturnType<typeof declaredMasses> => {
    let masses = declared.get(body);
    if (masses === undefined) {
      masses = declaredMasses(staging.bodies[body]!.rig);
      declared.set(body, masses);
    }
    return masses;
  };

  return (interval): boolean | null => {
    const { start, end }: IAutoMovieMotionInterval = interval;
    const second: number = start + (end - start) / 2;
    if (second <= start || second >= end) return false;
    // Curve pieces can hold a fixed split for part of a changing load. One cubic that changes does so in every
    // shorter time too, so only an interval across a knot is worth a cut.
    for (const load of loads) {
      const { value }: ICurveSpread = curveSpread(load, interval);
      if (value !== 0) return value === Infinity ? false : null;
    }
    // Friction in motion gives a force of one direction, which nothing here bounds.
    if (!moved && contacts.some(({ slides }) =>
      slides?.some((one) => one.interval.start < end && one.interval.end > start))) return false;
    if (!view || start < view.interval.start || end > view.interval.end)
      view = viewMovement({ staging, pieces }, seen, interval);
    if (!view) return null;
    const over: ISpan = { interval, second };
    const first: ISight | null = see(view.motion, over, (curve) => curve);
    if (!first) return null;
    let sight: ISight = first;
    let frame: ICarried = REST;
    for (const carrier of carriers) {
      const initial = frameOf(carrier, first, over);
      if (initial.shift > 0 || initial.angle > 0) {
        // Contacts that move against each other rest in no frame.
        if (stands || carriers.length > 1) return false;
        sight = steady(view.motion, initial.velocity, over) ?? first;
        frame = sight === first ? initial : frameOf(carrier, sight, over);
      }
    }
    const { load: { centre } }: ISight = sight;

    const placed: readonly AutoMovieKinematicsMassSupport.IContact[] | null = placeAll(contacts, second);
    if (!placed) return false;
    let bearers: readonly AutoMovieKinematicsMassSupport.IContact[] = placed;
    if (moved) {
      const up: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(gravity, -1 / fall);
      bearers = bearWeight(placed, up);
      if (frame.angle > 0 && !keepsCones(bearers, placed, up, frame.angle)) return false;
    }
    if (!bearers.length) return false;
    const { load, spread }: IBound = enter(boundLoad(sight, over), frame);
    if (!covers(centre, 0) || !covers(load.force, spread.force) || !covers(load.moment, spread.moment)) return false;
    // What may be missing is told along the level, which a frame that turns does not keep.
    return bearerOf(bearers).bears(load, centre, spread, frame.angle > 0 ? Math.max(margin, 0) : margin);
  };

  /** Move and weigh the bodies over an interval, or answer `null` where one of them has no weight that is known. */
  function see(motion: IMovementCurves, { interval, second }: ISpan, wayOf: ISight["wayOf"]): ISight | null {
    const moving: (body: number) => IMovedBody = moveBodies(motion, second, "right", interval);
    const load: IGroupLoad | string = weighGroup(bodies, (body) =>
      weighBody(body, staging.bodies[body]!, moving(body), gravity, massesOf(body)));
    return typeof load === "string" ? null : { moving, load, wayOf };
  }

  /** The same from a frame that goes on at an even speed, or `null` where some curve cannot be told from there. */
  function steady(motion: IMovementCurves, velocity: IAutoMovieVector3, over: ISpan): ISight | null {
    const still: IMovementCurves | null = steadyMovement(motion, velocity, over.second);
    const ways: Map<IAutoMovieStagedCurve, IAutoMovieStagedCurve> = new Map();
    for (const curve of [
      ...carriers.flatMap((one) => (one.type === "way" ? [one.place] : [])),
      ...applied.flatMap(({ at }) => at ?? []),
    ]) {
      const way: IAutoMovieStagedCurve | null = steadyCurve(curve, velocity, over.second);
      if (!way) return null;
      ways.set(curve, way);
    }
    return still && see(still, over, (curve) => ways.get(curve)!);
  }

  /** What the contacts have to give over an interval, about the common centre in its middle. */
  function boundLoad(
    { load: { mass, centre, whole, spread }, moving, wayOf }: ISight,
    { interval, second }: ISpan,
  ): IBound {
    let { force, moment }: IMassLoad = whole;
    let { force: pushOff, moment: turnOff }: IWrenchSpread = spread;
    let away: number | undefined;
    /** How far the common centre can be from its place in the middle. */
    const centreOff = (): number => (away ??= boundCentre(staging, bodies, moving, mass, massesOf));
    if (moved) {
      force = AutoMovieGeometryVector3.scale(gravity, -mass);
      moment = { x: 0, y: 0, z: 0 };
      pushOff = 0;
      turnOff = spreadTimes(centreOff(), mass * fall);
    }
    const vectorOf = (curve: IAutoMovieStagedCurve): IBoundVector => {
      const [values] = curveState(curve, second, "right");
      const value: IAutoMovieVector3 = vectorFrom(values);
      return { value, size: AutoMovieGeometryVector3.length(value), off: curveSpread(curve, interval).value };
    };
    for (const { force: push, moment: twist, at } of applied) {
      const pushed: IBoundVector = vectorOf(push);
      force = AutoMovieGeometryVector3.subtract(force, pushed.value);
      pushOff += pushed.off;
      if (at) {
        const point: IBoundVector = vectorOf(wayOf(at));
        const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(point.value, centre);
        moment = AutoMovieGeometryVector3.subtract(moment, AutoMovieGeometryVector3.cross(arm, pushed.value));
        turnOff += spreadProduct(AutoMovieGeometryVector3.length(arm), point.off, pushed.size, pushed.off) +
          SPREAD_ROUNDING * (point.size + AutoMovieGeometryVector3.length(centre)) * pushed.size;
      } else turnOff += spreadTimes(centreOff(), pushed.size + pushed.off);
      if (!twist) continue;
      const turned: IBoundVector = vectorOf(twist);
      moment = AutoMovieGeometryVector3.subtract(moment, turned.value);
      turnOff += turned.off;
    }
    return { load: { force, moment }, spread: { force: pushOff, moment: turnOff } };
  }
}

/**
 * See the loads of an interval from the frame in which the contacts rest.
 *
 * The point about which the moment is told goes along with that frame, which adds a lever to it, and the frame turns
 * both vectors by at most its angle.
 */
function enter({ load, spread }: IBound, { shift, angle }: ICarried): IBound {
  if (shift === 0 && angle === 0) return { load, spread };
  const push: number = AutoMovieGeometryVector3.length(load.force) + spread.force;
  const turn: number = spread.moment + spreadTimes(shift, push);
  return {
    load,
    spread: {
      force: spread.force + spreadTimes(angle, push),
      moment: turn + spreadTimes(angle, AutoMovieGeometryVector3.length(load.moment) + turn),
    },
  };
}

/** How the frame of a carrier goes over an interval, at the point of it where the common centre is in the middle. */
function frameOf(
  carrier: Carrier,
  { moving, wayOf, load: { centre } }: ISight,
  { interval, second }: ISpan,
): ICarried {
  if (carrier.type === "way") {
    const way: IAutoMovieStagedCurve = wayOf(carrier.place);
    const [, rates] = curveState(way, second, "right");
    const { value }: ICurveSpread = curveSpread(way, interval);
    return { shift: value, angle: 0, velocity: vectorFrom(rates) };
  }
  const link: IMovingFrame = moving(carrier.body).links[carrier.link]!;
  // A contact that does not turn along goes with the origin of its frame.
  const { spread, velocity }: IMovingFrame = shiftMoving(link, carrier.at ??
    AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(link.rotation), AutoMovieGeometryVector3.subtract(centre, link.position)));
  return { shift: spread!.position, angle: carrier.at ? 0 : spread!.angle, velocity };
}

/** What a contact goes with, `null` for the world, or `undefined` where nothing bounds its way. */
function carrierOf(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  { transport, place, attitude }: IContactMotion,
): Carrier | null | undefined {
  // The way of a bearer that never turns is exact, and any other one keeps the frame that it follows.
  if (!transport) return attitude ? undefined : place && { type: "way", place };
  const side = takeRelationSide(staging, transport.frame);
  if (!side.success || side.value.slides) return undefined;
  const { body, link, at }: IRelationSide = side.value;
  // A fixed body without curves stays where it begins.
  if (body < 0 || (staging.bodies[body]!.fixed && pieces.every((one) => one.body !== body))) return null;
  return { type: "link", body, link, at: transport.turns ? null : at.position };
}

/** Whether two contacts go as one. Two ways can begin at other places and still keep the distance between them. */
function isSame(a: Carrier, b: Carrier): boolean {
  if (a.type === "link")
    return b.type === "link" && a.body === b.body && a.link === b.link &&
      (a.at === null || b.at === null ? a.at === b.at : AutoMovieGeometryVector3.distance(a.at, b.at) === 0);
  return b.type === "way" && !a.place.repeats && !b.place.repeats &&
    a.place.times.length === b.place.times.length &&
    a.place.times.every((time, index) => time === b.place.times[index]) &&
    a.place.coefficients.every((one, index) => index % 4 === 0 || one === b.place.coefficients[index]);
}

/** The contacts at their places of one second, or `null` where one of them has none. */
function placeAll(
  contacts: readonly IMovingContact[],
  second: number,
): readonly AutoMovieKinematicsMassSupport.IContact[] | null {
  const placed: AutoMovieKinematicsMassSupport.IContact[] = [];
  for (const contact of contacts) {
    const one: AutoMovieKinematicsMassSupport.IContact | null = placeContactAt(contact, second, "right");
    if (!one) return null;
    placed.push(one);
  }
  return placed;
}

/**
 * Whether the contacts of a thing that something else moves keep the friction with which they bear its weight.
 *
 * `bearWeight` widens the cone of a face that leans to twice its slope. A face that turns can lean less, so only a
 * stated friction that is wide enough at each angle is the same all the time.
 */
function keepsCones(
  bearers: readonly AutoMovieKinematicsMassSupport.IContact[],
  stated: readonly AutoMovieKinematicsMassSupport.IContact[],
  up: IAutoMovieVector3,
  angle: number,
): boolean {
  if (angle > TURN) return false;
  // The sine is at most the angle, and the cosine at least what is left of 1 by half of its square.
  const tilt: number = angle / (1 - angle * angle / 2);
  return bearers.every(({ relation, normal }) => {
    if (!normal) return true;
    const upward: number = AutoMovieGeometryVector3.dot(normal, up);
    const slope: number = Math.sqrt(Math.max(0, 1 - upward * upward)) / upward;
    const left: number = 1 - slope * tilt;
    return left > 0 && stated.every((one) => one.relation !== relation || !one.normal ||
      (one.friction ?? 0) * left >= 2 * (slope + tilt));
  });
}

/** Bound how far the common centre of some bodies can be from its place in the middle, metres. */
function boundCentre(
  staging: IAutoMovieResolvedStaging,
  bodies: Int32Array,
  moving: (body: number) => IMovedBody,
  mass: number,
  massesOf: (body: number) => ReturnType<typeof declaredMasses>,
): number {
  let sum: number = 0;
  for (const body of bodies) {
    const { rig }: IAutoMovieResolvedBody = staging.bodies[body]!;
    const masses: readonly IAutoMovieRigMass[] | string = massesOf(body);
    if (typeof masses === "string") return Infinity;
    const { links, parted }: IMovedBody = moving(body);
    const attached: Uint8Array | null = attachedLinks(rig, parted);
    for (const [link, one] of masses.entries())
      if (one.mass > 0 && (!attached || attached[link]))
        sum += spreadTimes(one.mass, shiftMoving(links[link]!, one.centre).spread!.position);
  }
  return sum / mass * (1 + SPREAD_ROUNDING);
}

/** Whether some piece of a curve keeps its value. */
function holdsSomewhere({ coefficients, times, width }: IAutoMovieStagedCurve): boolean {
  for (let piece: number = 0; piece + 1 < times.length; ++piece) {
    let holds: boolean = true;
    for (let at: number = 4 * width * piece; holds && at < 4 * width * (piece + 1); ++at)
      holds = at % 4 === 0 || coefficients[at] === 0;
    if (holds) return true;
  }
  return false;
}

function vectorFrom(values: Float64Array): IAutoMovieVector3 {
  return { x: values[0]!, y: values[1]!, z: values[2]! };
}

/** What bears the bodies and how they move. */
interface IProps {
  readonly staging: IAutoMovieResolvedStaging;

  /** The movement of the bodies and of what bears them. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /** Numbers of the bodies that are borne together. */
  readonly bodies: Int32Array;
  readonly contacts: readonly IMovingContact[];

  /** Forces and moments on the bodies from outside other than weight. */
  readonly applied: readonly AutoMovieKinematicsMassMovement.IApplied[];

  /** Whether something that nobody states moves the bodies, so that their contacts bear the weight alone. */
  readonly moved: boolean;

  /** The reserve that is asked for, metres. Below 0 it is what may be missing. */
  readonly margin: number;

  /** The reader of contacts at their places of one second. */
  readonly bearerOf: (contacts: readonly AutoMovieKinematicsMassSupport.IContact[]) => IBearingReader;
}

/** An interval with the second in its middle. */
interface ISpan {
  readonly interval: IAutoMovieMotionInterval;
  readonly second: number;
}

/** The bodies over an interval, from the world or from what goes on at an even speed. */
interface ISight {
  readonly moving: (body: number) => IMovedBody;
  readonly load: IGroupLoad;

  /** Any other way in the world, as it is seen from there. */
  readonly wayOf: (curve: IAutoMovieStagedCurve) => IAutoMovieStagedCurve;
}

/** A load in the middle of an interval with how far it can be from there. */
interface IBound {
  readonly load: IMassLoad;
  readonly spread: IWrenchSpread;
}

/** A vector in the middle of an interval. */
interface IBoundVector {
  readonly value: IAutoMovieVector3;
  readonly size: number;

  /** How far it can be from there. */
  readonly off: number;
}

/** What a contact goes with. */
type Carrier = ICarrierLink | ICarrierWay;

interface ICarrierLink {
  readonly type: "link";
  readonly body: number;
  readonly link: number;

  /** The origin of the frame in the link that the contact follows without a turn, or `null` where it turns along. */
  readonly at: IAutoMovieVector3 | null;
}

interface ICarrierWay {
  readonly type: "way";

  /** How far the contact is from where it was read, metres in the world. */
  readonly place: IAutoMovieStagedCurve;
}

/** How the frame in which contacts rest goes over an interval. */
interface ICarried {
  /** How far it can take the common centre along, metres. */
  readonly shift: number;

  /** How far it can turn, radians. */
  readonly angle: number;

  /** The speed there in the middle, metres per second. */
  readonly velocity: IAutoMovieVector3;
}

const REST: ICarried = { shift: 0, angle: 0, velocity: { x: 0, y: 0, z: 0 } };
