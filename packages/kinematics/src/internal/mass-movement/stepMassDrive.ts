import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWorld } from "./IMassWorld";
import { cutCurveNumbers } from "./cutCurveNumbers";
import { placeStretchContacts } from "./placeStretchContacts";
import { readVectorCurve } from "./readVectorCurve";

const NONE: Vector = { x: 0, y: 0, z: 0 };

/**
 * Prepare the change over a fixed span for every trial of the departure speed.
 *
 * In the air these are the weight and what is applied. On a slide friction in motion comes to
 * them, with the push that keeps the mass on its plane. On an axle the speed goes along its way,
 * and only what the axle has to pass on changes it. A swing is that of a small pendulum.
 *
 * In free flight the two integrals are exact for each cubic force piece.
 *
 * @param drop How far the mass hangs below its contacts, metres.
 * @param level Whether the level way is asked for, or else the height.
 */
export function stepMassDrive(
  stretch: IMassStretch,
  from: number,
  to: number,
  drop: number,
  level: boolean,
  { frame: { enter }, gravity, fall }: IMassWorld,
): (point: IMassPoint) => IMassPoint {
  const { law, source: { mass, applied } } = stretch;
  const seconds: number = to - from;
  const only = ({ x, y, z }: Vector): Vector => (level
    ? { x, y: 0, z }
    : { x: 0, y, z: 0 });
  if (law === "swings") {
    const pivot: Vector = only(
      V.mean(
        placeStretchContacts(stretch, from, "right").flatMap(({ corners }) =>
          corners.map(enter),
        ),
      ),
    );
    const speed: number = Math.sqrt(fall / drop);
    const [c, s]: readonly [number, number] = [
      AutoMovieGeometryMath.cos(speed * seconds),
      AutoMovieGeometryMath.sin(speed * seconds),
    ];
    return ({ place, rate }) => {
      const out: Vector = V.subtract(place, pivot);
      return {
        place: V.add(pivot, V.addScaled(V.scale(out, c), rate, s / speed)),
        rate: V.addScaled(V.scale(rate, c), out, -s * speed),
      };
    };
  }

  const pull: Vector = enter(gravity);
  if (law === "free") {
    let speed = V.scale(pull, seconds);
    let offset = V.scale(speed, seconds / 2);
    for (const { force } of applied) {
      const [x, y, z] = cutCurveNumbers(force, { begin: from, end: to });
      let power = seconds / mass;
      for (let degree = 0; degree <= 3; ++degree) {
        const term = enter({ x: x![degree]!, y: y![degree]!, z: z![degree]! });
        const first = power / (degree + 1);
        speed = V.addScaled(speed, term, first);
        offset = V.addScaled(offset, term, first * seconds / (degree + 2));
        power *= seconds;
      }
    }
    const distance = only(offset);
    const change = only(speed);
    return ({ place, rate }) => ({
      place: V.add(V.addScaled(place, rate, seconds), distance),
      rate: V.add(rate, change),
    });
  }
  // The centre responds to the force alone, regardless of its moment or point.
  const forceAt = (second: number, side: AutoMovieCompilerSide): Vector => {
    if (applied.length === 0) return pull;
    let total: Vector = NONE;
    for (const { force } of applied)
      total =
      V.add(total, readVectorCurve(force, second, side));
    return V.addScaled(pull, enter(total), 1 / mass);
  };
  const contactsAt = (
    second: number,
    side: AutoMovieCompilerSide,
  ): readonly AutoMovieKinematicsMassSupport.IContact[] =>
    placeStretchContacts(stretch, second, side);
  const middle: number = from + seconds / 2;
  const moments: readonly (readonly [second: number, side: AutoMovieCompilerSide])[] =
    [
      [from, "right"],
      [middle, middle === to ? "left" : "right"],
      [to, "left"],
    ];

  if (law === "rolls") {
    const read = moments.map(([second, side]) => {
      const passes = contactsAt(second, side).flatMap((one) => one.passes ?? []);
      const along: Vector = V.normalize(
        V.mean(passes.map((one) => enter(one.along))),
      );
      const given: number = passes.reduce(
        (sum, { least, most }) => sum + Math.min(Math.max(0, least), most),
        0,
      );
      return {
        along,
        change: V.dot(forceAt(second, side), along) + given / mass,
      };
    });
    const [begun, half, ended] = read;
    const way: Vector = only(begun!.along);
    const size: number = V.dot(way, way);
    const change: number = (seconds /
      6) *
      (begun!.change +
      4 * half!.change +
      ended!.change);
    const middleChange: number = (seconds /
      24) *
      (5 * begun!.change + 8 * half!.change -
      ended!.change);
    return ({ place, rate }) => {
      const start: number = size > 0 ? V.dot(rate, way) / size : 0;
      const later: number = start + change;
      const between: number = start + middleChange;
      const gone: Vector = V.addScaled(
        V.addScaled(V.scale(begun!.along, start), half!.along, 4 * between),
        ended!.along,
        later,
      );
      return {
        place: V.addScaled(place, only(gone), seconds / 6),
        rate: only(V.scale(ended!.along, later)),
      };
    };
  }

  const [begun, half, ended]: readonly Vector[] = moments.map(
    ([second, side]) => {
      const force: Vector = forceAt(second, side);
      const placed = contactsAt(second, side);
      if (!placed.length) return only(force);
      const normal: Vector = V.normalize(
        V.mean(placed.map((one) => (one.normal ? enter(one.normal) : NONE))),
      );
      const rubs: Vector = V.scale(
        placed.reduce(
          (sum, { slides }) => (slides
            ? V.addScaled(sum, enter(slides.against), slides.friction)
            : sum),
          NONE,
        ),
        1 / placed.length,
      );
      const press: number = Math.max(0, -V.dot(force, normal));
      return only(V.addScaled(force, V.add(normal, rubs), press));
    },
  );
  const offset: Vector = V.addScaled(begun!, half!, 2);
  const speed: Vector = V.add(V.addScaled(begun!, half!, 4), ended!);
  return ({ place, rate }) => ({
    place: V.addScaled(
      V.addScaled(place, rate, seconds),
      offset,
      (seconds * seconds) / 6,
    ),
    rate: V.addScaled(rate, speed, seconds / 6),
  });
}
