import type { IAutoMovieVector3 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { ILineStop } from "../model-lines/ILineStop";
import { tautLine } from "../model-lines/tautLine";
import { addScaled, cross, distance, dot, length, subtract } from "../vectors/vector3";
import type { ILineStanding } from "./ILineStanding";
import type { IMechanismMove } from "./IMechanismMove";
import type { IRouteRates } from "./IRouteRates";

/**
 * Bound how the length of a tight line between two points over round bodies changes on a way.
 *
 * The length jumps only where the line changes the side on which it passes a body, or where a
 * neighbour of the body comes within it. Across its axis, a cylinder keeps the stated side while
 * no neighbour crosses the ray that points away from it. A sphere keeps it while both ends lie on
 * the half of space towards it. Without a side, the line takes the shorter way, whose length does
 * not jump where the two are equal. A neighbour that is a body itself holds the line anywhere on
 * its surface.
 *
 * While the route is kept, the length changes at each stop along the direction of the line there.
 * So its rate is at most the speed of each two neighbours seen from each other. Over parallel
 * cylinders that keep their directions, a tangent of the length `s` between two of them turns by
 * at most the speed over `s`. The rate also stays continuous where the line begins to touch a
 * body, so the turns and the accelerations together bound its change. Over a sphere, or where the
 * shorter way can change, only the rate is bounded.
 *
 * Several bodies in a row are judged where all are parallel cylinders with stated sides.
 *
 * @param run Two points and the round bodies between them, at least one.
 */
export function routeRates(
  run: readonly ILineStanding[], from: IMechanismMove.Travels, to: IMechanismMove.Travels,
): IRouteRates {
  const { leads, follows } = run[0]!.move;
  if (run.every(({ move }) => move.leads === leads && move.follows === follows))
    return { kept: true, speed: 0, change: 0 };
  const stops: readonly IStop[] = run.map(({ move, at, round }): IStop => ({
    ...move.rates(at, from, to),
    at: move.place(at, ...from),
    radius: round?.radius ?? 0,
    axis: round?.axis ? move.along(round.axis, ...from) : null,
    side: round?.side ? move.along(round.side, ...from) : null,
    tilt: round?.axis ? move.turning(round.axis, from, to) : 0,
    swing: round?.side ? move.turning(round.side, from, to) : 0,
  }));
  const bodies: readonly IStop[] = stops.slice(1, -1);
  const lone: boolean = bodies.length === 1;
  const { axis } = bodies[0]!;
  const tilt: number = bodies.reduce((most, body) => Math.max(most, body.tilt), 0);
  const upright: boolean = axis !== null && tilt <= PARALLEL;
  let speed: number = 0;
  let acceleration: number = 0;
  for (let i: number = 1; i < stops.length; ++i) {
    speed += goneOf(stops[i - 1]!, stops[i]!);
    acceleration += stops[i - 1]!.acceleration + stops[i]!.acceleration;
  }
  const lost: IRouteRates = { kept: false, speed, change: Infinity };
  if (
    !lone &&
    !(axis !== null && upright && bodies.every((body) =>
      body.axis !== null && body.side !== null && length(cross(axis, body.axis)) <= PARALLEL))
  )
    return lost;
  for (const body of bodies)
    for (const other of stops)
      if (other !== body && !keeps(body, other)) return lost;
  if (!upright || !steady()) return { kept: true, speed, change: Infinity };
  const least: number = tautLine(stops.map((stop, i): ILineStop =>
    i > 0 && i < stops.length - 1
      ? { type: "round", at: stop.at, radius: stop.radius, axis: stop.axis, side: stop.side }
      : { type: "point", at: stop.at })).length - speed;
  if (least <= 0) return { kept: true, speed, change: Infinity };
  let change: number = (speed * speed) / least + acceleration;
  for (let i: number = 0; i < stops.length; ++i)
    for (let k: number = i + 1; k < stops.length; ++k) {
      if (i === 0 && k === stops.length - 1) continue;
      const [a, b] = [stops[i]!, stops[k]!];
      const gone: number = goneOf(a, b);
      const gap: number = length(across(a, b)) - gone;
      const both: number = a.radius + b.radius;
      change += (gone * gone) / Math.sqrt((gap - both) * (gap + both));
    }
  return { kept: true, speed, change };

  /** The way of one stop seen from another, with what the turning axis adds at their distance. */
  function goneOf(a: IStop, b: IStop): number {
    const own: number = a.speed + b.speed;
    return own + tilt * (distance(a.at, b.at) + own);
  }

  /** From one stop to another, across the axis of the bodies. */
  function across(a: IStop, b: IStop): IAutoMovieVector3 {
    const offset: IAutoMovieVector3 = subtract(b.at, a.at);
    return axis ? addScaled(offset, axis, -dot(offset, axis)) : offset;
  }

  /** Whether a stop stays outside a body and never lets the line change its side of it. */
  function keeps(body: IStop, other: IStop): boolean {
    const offset: IAutoMovieVector3 = across(body, other);
    const size: number = length(offset);
    const gone: number = goneOf(body, other) + other.radius;
    if (size - gone - body.radius <= weldDistance(size)) return false;
    if (body.side === null) return true;
    const turned: number = body.swing + tilt;
    if (!axis) return dot(offset, body.side) - gone - turned * (size + gone) > SIDE * size;
    const side: IAutoMovieVector3 = addScaled(body.side, axis, -dot(body.side, axis));
    const lean: number = length(side);
    if (lean - turned <= SIDE) return false;
    return offRay(offset, side, lean, gone, (Math.PI / 2) * (turned / lean));
  }

  /** Whether a lone body without a side keeps the shorter of its two ways. */
  function steady(): boolean {
    if (!lone || bodies[0]!.side !== null) return true;
    const [first, last] = [across(bodies[0]!, stops[0]!), across(bodies[0]!, stops[2]!)];
    const size: number = length(first);
    return offRay(
      last,
      first,
      size,
      goneOf(bodies[0]!, stops[2]!),
      (Math.PI / 2) * (goneOf(bodies[0]!, stops[0]!) / size),
    );
  }

  /**
   * Whether a place that goes no farther than `gone` stays off the ray against `way`, which turns
   * by no more than `turned` radians.
   */
  function offRay(
    place: IAutoMovieVector3, way: IAutoMovieVector3, size: number, gone: number, turned: number,
  ): boolean {
    const far: number = length(place);
    const near: number = dot(place, way) >= 0 ? far : length(cross(place, way)) / size;
    return near - gone - turned * (far + gone) > SIDE * far;
  }
}

/** A stop where the way starts, and how it moves from there. */
interface IStop extends IMechanismMove.IRates {
  readonly at: IAutoMovieVector3;

  /** Radius of its body, or 0 for a point. */
  readonly radius: number;
  readonly axis: IAutoMovieVector3 | null;
  readonly side: IAutoMovieVector3 | null;

  /** How fast the axis turns. */
  readonly tilt: number;

  /** How fast the side turns. */
  readonly swing: number;
}

/** Radians within which two axes are one direction. Over a line this moves its length by less than its rounding. */
const PARALLEL: number = 1e-12;

/** Radians about the ray against the side within which rounding can choose the other way, as `wrapCircle` has it. */
const SIDE: number = 2e-6;
