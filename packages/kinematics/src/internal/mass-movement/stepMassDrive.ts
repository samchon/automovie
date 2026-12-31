import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWorld } from "./IMassWorld";
import { cutCurveNumbers } from "./cutCurveNumbers";
import { placeStretchContacts } from "./placeStretchContacts";
import { readVectorCurve } from "./readVectorCurve";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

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
  const only = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => (level
    ? { x, y: 0, z }
    : { x: 0, y, z: 0 });
  if (law === "swings") {
    const pivot: IAutoMovieVector3 = only(
      AutoMovieGeometryVector3.mean(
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
      const out: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(place, pivot);
      return {
        place: AutoMovieGeometryVector3.add(pivot, AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(out, c), rate, s / speed)),
        rate: AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(rate, c), out, -s * speed),
      };
    };
  }

  const pull: IAutoMovieVector3 = enter(gravity);
  if (law === "free") {
    let speed = AutoMovieGeometryVector3.scale(pull, seconds);
    let offset = AutoMovieGeometryVector3.scale(speed, seconds / 2);
    for (const { force } of applied) {
      const [x, y, z] = cutCurveNumbers(force, { begin: from, end: to });
      let power = seconds / mass;
      for (let degree = 0; degree <= 3; ++degree) {
        const term = enter({ x: x![degree]!, y: y![degree]!, z: z![degree]! });
        const first = power / (degree + 1);
        speed = AutoMovieGeometryVector3.addScaled(speed, term, first);
        offset = AutoMovieGeometryVector3.addScaled(offset, term, first * seconds / (degree + 2));
        power *= seconds;
      }
    }
    const distance = only(offset);
    const change = only(speed);
    return ({ place, rate }) => ({
      place: AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.addScaled(place, rate, seconds), distance),
      rate: AutoMovieGeometryVector3.add(rate, change),
    });
  }
  // The centre responds to the force alone, regardless of its moment or point.
  const forceAt = (second: number, side: AutoMovieCompilerSide): IAutoMovieVector3 => {
    if (applied.length === 0) return pull;
    let total: IAutoMovieVector3 = NONE;
    for (const { force } of applied)
      total =
      AutoMovieGeometryVector3.add(total, readVectorCurve(force, second, side));
    return AutoMovieGeometryVector3.addScaled(pull, enter(total), 1 / mass);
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
      const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
        AutoMovieGeometryVector3.mean(passes.map((one) => enter(one.along))),
      );
      const given: number = passes.reduce(
        (sum, { least, most }) => sum + Math.min(Math.max(0, least), most),
        0,
      );
      return {
        along,
        change: AutoMovieGeometryVector3.dot(forceAt(second, side), along) + given / mass,
      };
    });
    const [begun, half, ended] = read;
    const way: IAutoMovieVector3 = only(begun!.along);
    const size: number = AutoMovieGeometryVector3.dot(way, way);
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
      const start: number = size > 0 ? AutoMovieGeometryVector3.dot(rate, way) / size : 0;
      const later: number = start + change;
      const between: number = start + middleChange;
      const gone: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
        AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(begun!.along, start), half!.along, 4 * between),
        ended!.along,
        later,
      );
      return {
        place: AutoMovieGeometryVector3.addScaled(place, only(gone), seconds / 6),
        rate: only(AutoMovieGeometryVector3.scale(ended!.along, later)),
      };
    };
  }

  const [begun, half, ended]: readonly IAutoMovieVector3[] = moments.map(
    ([second, side]) => {
      const force: IAutoMovieVector3 = forceAt(second, side);
      const placed = contactsAt(second, side);
      if (!placed.length) return only(force);
      const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
        AutoMovieGeometryVector3.mean(placed.map((one) => (one.normal ? enter(one.normal) : NONE))),
      );
      const rubs: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
        placed.reduce(
          (sum, { slides }) => (slides
            ? AutoMovieGeometryVector3.addScaled(sum, enter(slides.against), slides.friction)
            : sum),
          NONE,
        ),
        1 / placed.length,
      );
      const press: number = Math.max(0, -AutoMovieGeometryVector3.dot(force, normal));
      return only(AutoMovieGeometryVector3.addScaled(force, AutoMovieGeometryVector3.add(normal, rubs), press));
    },
  );
  const offset: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(begun!, half!, 2);
  const speed: IAutoMovieVector3 = AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.addScaled(begun!, half!, 4), ended!);
  return ({ place, rate }) => ({
    place: AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.addScaled(place, rate, seconds),
      offset,
      (seconds * seconds) / 6,
    ),
    rate: AutoMovieGeometryVector3.addScaled(rate, speed, seconds / 6),
  });
}
