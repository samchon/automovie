import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeManoeuvre } from "../../../core/AutoMovieArchetypeManoeuvre";
import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeOval } from "../../../core/AutoMovieArchetypeOval";

import { placeOnOvalCourse } from "./placeOnOvalCourse";

/**
 * Admit ordered pace marks, account for the longer turns of an outer lane and include its terminal film sample.
 */
export function sampleOvalLane(
  archetype: string,
  oval: AutoMovieArchetypeOval.IOval,
  marks: readonly AutoMovieArchetypeOval.IMark[],
  start: number,
  step: number,
  range: AutoMovieArchetypeManoeuvre.ISpeedRange,
): AutoMovieArchetypeTrajectory.ISample[] {
  marks.forEach((mark: AutoMovieArchetypeOval.IMark, i: number): void => {
    const widest: number = (oval.radius + mark.offset) / oval.radius;
    function refuse(reason: string): never {
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: `marks[${i}]`,
        value: mark,
        feasible: {
          kind: "range",
          minimum: range.minimum,
          maximum: range.maximum / widest,
          unit: "m/s",
        },
        reason,
        fix: "keep each mark after the one before, on or outside the rail, at a pace the gallop keeps",
      });
    }
    if (i > 0 && mark.distance <= marks[i - 1]!.distance)
      refuse(`mark ${i} at ${mark.distance} m is not after the one before`);
    if (mark.offset < 0)
      refuse(`an offset of ${mark.offset} m is inside the rail`);
    if (mark.speed < range.minimum || mark.speed * widest > range.maximum)
      refuse(
        `a pace of ${mark.speed} m/s at ${mark.offset} m out runs ${mark.speed * widest} m/s on a turn, outside the gallop's ${range.minimum} to ${range.maximum} m/s`,
      );
  });

  // The film second each mark is reached.
  const reach: number[] = [start];
  for (let i: number = 1; i < marks.length; ++i) {
    const a: AutoMovieArchetypeOval.IMark = marks[i - 1]!;
    const b: AutoMovieArchetypeOval.IMark = marks[i]!;
    const span: number = b.distance - a.distance;
    reach.push(
      reach[i - 1]! +
        (b.speed === a.speed
          ? span / a.speed
          : (span * Math.log(b.speed / a.speed)) / (b.speed - a.speed)),
    );
  }
  const end: number = reach[reach.length - 1]!;
  function at(seconds: number): AutoMovieArchetypeTrajectory.ISample {
    let i: number = 0;
    while (i + 2 < reach.length && reach[i + 1]! <= seconds) ++i;
    const a: AutoMovieArchetypeOval.IMark = marks[i]!;
    const b: AutoMovieArchetypeOval.IMark = marks[i + 1]!;
    const t: number = seconds - reach[i]!;
    const k: number = (b.speed - a.speed) / (b.distance - a.distance);
    const along: number =
      k === 0 ? a.speed * t : (a.speed * (Math.exp(k * t) - 1)) / k;
    const u: number = Math.min(1, along / (b.distance - a.distance));
    const placed: IAutoMovieVector3 = placeOnOvalCourse(
      oval,
      a.distance + along,
      a.offset + (b.offset - a.offset) * u,
    );
    return { time: seconds, x: placed.x, y: placed.y, z: placed.z };
  }
  const samples: AutoMovieArchetypeTrajectory.ISample[] = [];
  for (let k: number = 0; start + k * step < end; ++k)
    samples.push(at(start + k * step));
  samples.push(at(end));
  return samples;
}
