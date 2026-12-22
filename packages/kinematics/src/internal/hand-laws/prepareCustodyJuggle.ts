import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as M,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { gripFrame } from "../human-custody/gripFrame";
import { heldFrame } from "../human-custody/heldFrame";
import type { ICustodyAction } from "../human-custody/ICustodyAction";
import type { IGripWindow } from "../human-custody/IGripWindow";
import type { IHold } from "../human-custody/IHold";
import { motionFailure } from "../motion/motionFailure";
import type { IJuggleThrow } from "./IJuggleThrow";
import { leastAcceleration } from "./leastAcceleration";
import { prepareSiteswap } from "./prepareSiteswap";
import { stretchedReach } from "./stretchedReach";

const UP: Vector = V.create(0, 1, 0);

/** Where the open hand of one side works. */
interface IStation {
  readonly side: AutoMovieHumanSide;
  /** The unit vector away from the middle of the body. */
  readonly out: Vector;
  /** The attitude of the grip socket, with the palm up and the fingers forward. */
  readonly attitude: Rotation;
  /** The grip socket with the upper arm hanging and the forearm level. */
  readonly place: Vector;
  /** Metres from shoulder to elbow. */
  readonly arm: number;
  /** Metres that a straight arm reaches from the shoulder, down and sideways, with the wrist a forearm ahead. */
  readonly span: number;
}

/** An instant at which a hand has a prop's own place and velocity. */
interface IPass {
  readonly time: number;
  readonly at: Vector;
  readonly velocity: Vector;
}

interface IFlight {
  readonly prop: number;
  readonly start: number;
  readonly end: number;
  readonly from: Vector;
  readonly velocity: Vector;
}

/**
 * Juggle held props through the timetable of a siteswap.
 *
 * Each hand works in front of its own shoulder, with the elbow at the side and the
 * forearm level, as jugglers are taught to stand. It lets go inside of that place
 * and catches outside of it, at least a prop's width apart, so that a rising prop
 * passes beside a falling one, and farther apart where two flights would touch.
 *
 * A prop leaves with the velocity that takes it to its catch in the time of the
 * pattern, and is caught at the velocity with which it comes down. The hand has the
 * same velocities. Between them it takes the way of least acceleration within the
 * room of the arm.
 *
 * @param scene.held The holds by prop.
 * @param scene.terminal The end of the performance.
 * @param scene.close End a hold at a film second.
 * @param scene.open Enter a new hold with its custody.
 * @returns The throws, for the flights between the holds.
 */
export function prepareCustodyJuggle(
  context: ICustodyAction,
  request: Extract<IHumanAction.Part, { type: "custodyJuggle" }>["props"],
  scene: {
    readonly held: ReadonlyMap<string, IHold>;
    readonly terminal: number;
    close(hold: IHold, time: number): void;
    open(custody: Reader.ICustody, hold: Omit<IHold, "index">): IHold;
  },
): IAutoMovieResult<readonly IJuggleThrow[], IAutoMovieCompilerFinding, null> {
  const { row, times, rigs, base, arms } = context;
  const { performer, action, entry, interval } = row;
  const { terminal } = scene;
  const names: readonly string[] = request.props;
  const start: number | undefined = times.get(request.start);
  if (start === undefined || start <= entry || start > interval.end)
    return motionFailure("motion.juggle", "timing", request.start, "a first throw within the action, after its entry",
      "The hands have no time to come up.", ["start"]);
  if (new Set(names).size < names.length) return motionFailure("motion.juggle", "parameter", names.length,
    "props that each appear once", "One prop is in two places of the pattern.", ["props"]);
  const table = prepareSiteswap(request, names.length, request.lead ?? "right");
  if (!table.success) return table;
  const { throws, holds } = table.value;
  const last: number = start + Math.max(...throws.map(({ release, arrival, caught }) => caught ? arrival : release));
  if (last > interval.end) return motionFailure("motion.juggle", "timing", last,
    `a last catch by the end of the action at ${interval.end} s`, "The action ends while props are in the air.", ["throws"]);

  const rig = rigs.get(performer);
  const opening: Reader.ISubject | undefined = base(performer, { filmSecond: entry });
  const owner: Reader.ISubject | undefined = base(performer, { filmSecond: start });
  const closing: Reader.ISubject | undefined = base(performer, interval.end < terminal
    ? { filmSecond: interval.end } : { filmSecond: interval.end, side: "left" });
  if (!rig || !opening || !owner || !closing) return motionFailure("motion.juggle", "reference", performer,
    "a posed performer throughout the action", "The hands have no body to throw from.");
  for (const { release, arrival, caught } of throws) for (const time of caught ? [release, arrival] : [release]) {
    const root: Frame | undefined = base(performer, { filmSecond: start + time, side: "left" })?.root;
    if (!root || V.distance(root.position, owner.root.position) > Film.FILM_SITE ||
        Q.angle(root.rotation, owner.root.rotation) > Film.FILM_SITE_ATTITUDE * Q.DEG2RAD)
      return motionFailure("motion.juggle", "service", performer, "a performer who juggles in one place",
        `The body has moved on ${start + time} s.`);
  }

  const heading: Vector = Q.rotateVector(owner.root.rotation, V.create(0, 0, 1));
  const forward: Vector = V.normalize({ ...heading, y: 0 });
  const left: Vector = V.cross(UP, forward);
  const stations: Map<AutoMovieHumanSide, IStation> = new Map();
  for (const side of ["left", "right"] as const) {
    const upper = owner.bones?.[Index[`${side}UpperArm`]];
    const lower = owner.bones?.[Index[`${side}LowerArm`]];
    const wrist = owner.bones?.[Index[`${side}Hand`]];
    const knuckle = owner.bones?.[Index[`${side}MiddleProximal`]];
    const socket: Frame | undefined = rig.sites.get(side === "left" ? "gripLeft" : "gripRight")?.frame;
    const reach: number | null = stretchedReach(rig, owner, side);
    if (!upper || !lower || !wrist || !knuckle || !socket || reach === null)
      return motionFailure("motion.juggle", "reference", side, "a posed arm with a measured hand",
        "The performer has no hand to throw with.");
    const arm: number = V.distance(upper.worldPosition, lower.worldPosition);
    const forearm: number = V.distance(lower.worldPosition, wrist.worldPosition);
    const fingers: Vector = Q.rotateVector(Q.inverse(socket.rotation), Rigid.prepareLocalPoint(Rigid.bone(wrist))(knuckle.worldPosition));
    const attitude: Rotation = Rotations.aimPlane(UP, fingers, UP, forward, 0);
    const shoulder: Vector = Rigid.preparePoint(owner.root)(upper.worldPosition);
    const raised: Vector = V.addScaled(V.addScaled(shoulder, UP, -arm), forward, forearm);
    const hand: Rotation = Q.multiply(attitude, Q.inverse(socket.rotation));
    stations.set(side, { side, attitude, out: side === "left" ? left : V.scale(left, -1),
      place: V.add(raised, Q.rotateVector(hand, socket.position)),
      arm, span: Math.sqrt(Math.max(0, reach * reach - forearm * forearm)) });
  }

  /** What each prop brings along: its hold, its size, its attitude in flight and where the first hand has its centre. */
  const items: { readonly hold: IHold; readonly grip: IGripWindow; readonly centre: Vector; readonly radius: number;
    readonly rotation: Rotation; readonly offset: Vector }[] = [];
  for (const [i, name] of names.entries()) {
    const first: AutoMovieHumanSide = holds.find((hold) => hold.prop === i)!.side;
    const hold: IHold | undefined = scene.held.get(name);
    const grip: IGripWindow | undefined = hold?.grips[0];
    if (!hold || !grip || hold.performer !== performer || hold.grips.length > 1 || grip.side !== first ||
        grip.start > entry || (hold.paths.at(-1)?.stop ?? entry) > entry)
      return motionFailure("motion.juggle", "reference", name, `a prop that rests in the ${first} hand alone at the entry`,
        "The hand that first throws the prop does not have it.", ["props", i]);
    const sphere = context.props.spheres?.get(name);
    if (!sphere) return motionFailure("motion.juggle", "service", name, "a ball",
      "The flight of another shape needs a stated turning.", ["props", i]);
    const { attitude } = stations.get(first)!;
    items.push({ hold, grip, centre: sphere.centre, radius: sphere.radius,
      rotation: Q.multiply(attitude, Q.inverse(grip.local.rotation)),
      offset: Q.rotateVector(attitude, Rigid.prepareLocalPoint(grip.local)(sphere.centre)) });
  }
  /** From the socket of a hand to the centre of a prop in it. The other hand has it as a mirror does. */
  const offsetIn = (prop: number, side: AutoMovieHumanSide): Vector => {
    const { offset, grip } = items[prop]!;
    return grip.side === side ? offset : V.addScaled(offset, left, -2 * V.dot(offset, left));
  };

  const widest: number = Math.max(...items.map(({ radius }) => radius));
  const inner: number = Math.min(...holds.map(({ prop, side }) => {
    const { out, place } = stations.get(side)!;
    return V.dot(V.subtract(V.add(place, offsetIn(prop, side)), owner.root.position), out);
  })) - widest;
  if (inner < widest) return motionFailure("motion.juggle", "affordance", widest,
    "a radius with which two props pass before each half of the body", "The props are too large for the shoulders.", ["props"]);
  /** The flights with the release and the catch a distance to either side of the place of the hand. */
  const fly = (aside: number): readonly IFlight[] => throws.map(({ prop, from, to, release, arrival }) => {
    const giver: IStation = stations.get(from)!;
    const taker: IStation = stations.get(to)!;
    const origin: Vector = V.add(V.addScaled(giver.place, giver.out, -aside), offsetIn(prop, from));
    const target: Vector = V.add(V.addScaled(taker.place, taker.out, aside), offsetIn(prop, to));
    const seconds: number = arrival - release;
    return { prop, start: start + release, end: start + arrival, from: origin,
      velocity: V.addScaled(V.scale(V.subtract(target, origin), 1 / seconds), UP, Gravity.STANDARD * seconds / 2) };
  });
  const at = ({ from, velocity, start: begin }: IFlight, second: number): Vector => {
    const t: number = second - begin;
    return V.addScaled(V.addScaled(from, velocity, t), UP, -Gravity.STANDARD * t * t / 2);
  };
  /** The least room between two props in the air. Both fall alike, so they pass each other on a straight line. */
  const closest = (aside: number): { gap: number; pair: string; second: number } => {
    let least = { gap: Infinity, pair: "", second: start };
    const flights: readonly IFlight[] = fly(aside);
    for (const [i, a] of flights.entries()) for (const b of flights.slice(i + 1)) {
      const from: number = Math.max(a.start, b.start);
      const span: number = Math.min(a.end, b.end) - from;
      if (span <= 0 || a.prop === b.prop) continue;
      const apart: Vector = V.subtract(at(a, from), at(b, from));
      const passing: Vector = V.scale(V.subtract(V.subtract(at(a, from + span), at(b, from + span)), apart), 1 / span);
      const speed: number = V.dot(passing, passing);
      const t: number = speed === 0 ? 0 : Math.min(span, Math.max(0, -V.dot(apart, passing) / speed));
      // Each hand may be as far from its place as the film cannot show.
      const gap: number = V.length(V.addScaled(apart, passing, t)) - items[a.prop]!.radius - items[b.prop]!.radius - Film.FILM_SITE;
      if (gap < least.gap) least = { gap, pair: `${names[a.prop]} and ${names[b.prop]}`, second: from + t };
    }
    return least;
  };
  let aside: number = widest;
  if (closest(widest).gap < 0) {
    const wide = closest(inner);
    if (wide.gap < 0) return motionFailure("motion.juggle", "infeasible", wide.pair,
      "a height, a dwell or a pattern whose throws pass clear of each other",
      `The props meet in the air at ${wide.second} s.`, ["pattern"]);
    aside = M.bracketedRoot((value) => closest(value).gap, widest, inner, Film.FILM_REFINEMENT);
  }

  const flights: readonly IFlight[] = fly(aside);
  const passes: Record<AutoMovieHumanSide, IPass[]> = { left: [], right: [] };
  for (const [i, { prop, from, to, caught }] of throws.entries()) {
    const flight: IFlight = flights[i]!;
    passes[from].push({ time: flight.start, at: V.subtract(flight.from, offsetIn(prop, from)), velocity: flight.velocity });
    if (caught) passes[to].push({ time: flight.end, at: V.subtract(at(flight, flight.end), offsetIn(prop, to)),
      velocity: V.addScaled(flight.velocity, UP, -Gravity.STANDARD * (flight.end - flight.start)) });
  }

  const { share } = Sampling.prepareMinimumJerk();
  const still: Vector = V.create(0, 0, 0);
  const sockets: Map<AutoMovieHumanSide, (second: number) => Frame> = new Map();
  for (const station of stations.values()) {
    const { side, out, place, attitude, arm, span } = station;
    const inside: IHold | undefined = items.find(({ grip }) => grip.side === side)?.hold;
    const carried: Frame | null | undefined = inside && heldFrame(inside, opening, entry, rigs);
    const entered: Frame | null = carried ? Rigid.prepareCompose(carried)(inside!.grips[0]!.local) : gripFrame(rigs, opening, side);
    if (!entered) return motionFailure("motion.juggle", "reference", side, "a measured hand at the entry",
      "The hand has no pose to come from.");
    const met: readonly IPass[] = passes[side].sort((a, b) => a.time - b.time);
    const stops: readonly IPass[] = [{ time: entry, at: entered.position, velocity: still },
      ...met.length ? met : [{ time: start, at: place, velocity: still }]];
    const way: readonly IPass[] = stops.at(-1)!.time < interval.end
      ? [...stops, { time: interval.end, at: place, velocity: still }] : stops;
    const rooms: readonly (readonly [Vector, readonly [number, number]])[] = [
      [out, [-inner, Math.sqrt(Math.max(0, span * span - arm * arm))]],
      [UP, [arm - Math.sqrt(Math.max(arm * arm, span * span - aside * aside)), Infinity]],
      [forward, [-Infinity, Infinity]],
    ];
    const legs = way.slice(1).map((to, i) => {
      const from: IPass = way[i]!;
      return { from: from.time, axes: rooms.map(([axis, room]) => [axis, leastAcceleration(
        { at: V.dot(V.subtract(from.at, place), axis), speed: V.dot(from.velocity, axis) },
        { at: V.dot(V.subtract(to.at, place), axis), speed: V.dot(to.velocity, axis) }, to.time - from.time, room)] as const) };
    });
    const turned = Q.prepareSlerp(entered.rotation, attitude);
    const socket = (second: number): Frame => {
      const leg = legs[Math.max(0, legs.filter(({ from }) => from <= second).length - 1)]!;
      let position: Vector = place;
      for (const [axis, along] of leg.axes) position = V.addScaled(position, axis, along(second - leg.from));
      return { position, rotation: second >= start ? attitude : turned(share((second - entry) / (start - entry))) };
    };
    sockets.set(side, socket);
    arms.push({ performer, side, action, start: entry, end: interval.end,
      kept: [{ start: entry, end: entry }, ...met.map(({ time }) => ({ start: time, end: time }))],
      terms: () => ({ free: [], span: null, on: null }), at: ({ filmSecond }) => socket(filmSecond) });
  }

  for (const { prop, side, start: caught, end: thrown } of holds) {
    const { hold, grip, centre, rotation } = items[prop]!;
    const until: number = thrown === null ? terminal : start + thrown;
    let current: IHold = hold;
    if (caught !== null || hold.paths.length) {
      const from: number = caught === null ? entry : start + caught;
      if (caught === null) scene.close(hold, entry);
      const local: Frame = caught === null ? grip.local : Rigid.prepareRelative({
        position: V.scale(Q.rotateVector(rotation, centre), -1), rotation,
      })({ position: V.scale(offsetIn(prop, side), -1), rotation: stations.get(side)!.attitude });
      current = scene.open({ interval: { start: from, end: until }, prop: names[prop]!, carrier: performer,
        site: side === "left" ? "gripLeft" : "gripRight", bone: `${side}Hand`, moving: false, frame: Rigid.inverse(local) },
      { prop: names[prop]!, performer, requiredUntil: from, paths: [],
        grips: [{ side, site: grip.site, local, start: from, end: until }] });
    }
    if (thrown !== null) scene.close(current, until);
    else if (interval.end < terminal) {
      const { local } = current.grips[0]!;
      const free: Frame = Rigid.prepareRelative(closing.root)(Rigid.prepareParent(local)(sockets.get(side)!(interval.end)));
      current.paths.push({ action, start: interval.end, stop: interval.end, kept: [{ start: interval.end, end: interval.end }],
        at: (_, subject) => Rigid.prepareCompose(subject.root)(free) });
    }
  }
  return { success: true, value: throws.map(({ prop, from, caught }, i): IJuggleThrow => {
    const flight: IFlight = flights[i]!;
    return { row, prop: names[prop]!, side: from, time: flight.start, duration: flight.end - flight.start,
      point: at(flight, flight.end), caught };
  }) };
}
